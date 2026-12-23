mod auth;
mod catalog;
mod dashboards;
mod error;
mod events;
mod indexes;
mod logs;
mod metrics;
mod params;
mod services;
mod time;
mod traces;

use std::sync::Arc;
use std::time::Duration;

use anyhow::{Context, ensure};
use axum::extract::{MatchedPath, Request};
use axum::middleware::{self, Next};
use axum::response::Response;
use axum::routing::get;
use axum::{Json, Router};
use jiff::Timestamp;
use otelo_indexed_storage::query::{MAX_PAGE_ROWS, SpanGroupRank, SpanSort};
use otelo_indexed_storage::{RangeQueries, Storage, TimeRange};
use otelo_query::Signal;
use otelo_state::StateFile;
use tokio_util::sync::CancellationToken;
use tracing::Instrument;
use tracing::field::Empty;
use utoipa::OpenApi;
use utoipa_axum::router::OpenApiRouter;
use utoipa_axum::routes;

use crate::error::{ApiError, ApiResult};
use crate::time::check_limit;

pub use auth::{ApiAccess, ApiSecret, LoginBody, require_secret};
pub use catalog::{
    CompletionKind, Completions, FieldBody, FieldOriginBody, FieldValueBody, SignalName,
    SuggestionBody,
};
pub use error::ErrorBody;
pub use indexes::{IndexBody, IndexList, IndexedSignalName};
pub use time::{convert_to_unix_nanos, parse_duration, parse_time};

const MAX_ROW_LIMIT: usize = 10_000;

#[derive(Clone, Copy)]
pub(crate) struct RowLimits {
    default_rows: usize,
    max_rows: usize,
}

impl RowLimits {
    pub(crate) const fn up_to_max_rows(default_rows: usize) -> Self {
        Self {
            default_rows,
            max_rows: MAX_ROW_LIMIT,
        }
    }

    pub(crate) const fn up_to_max_page_rows(default_rows: usize) -> Self {
        Self {
            default_rows,
            max_rows: MAX_PAGE_ROWS,
        }
    }
}

pub(crate) const QUERY_TIME_LIMIT: Duration = Duration::from_secs(10);

const HOUR_NS: i64 = 3_600_000_000_000;

// The `signal`, `sort`, and `rank` query parameters refer to the Signal, SpanSort, and
// SpanGroupRank schemas, and no body holds one, so only this list puts them in the spec.
#[derive(OpenApi)]
#[openapi(
    version = "3.2.0",
    info(
        title = "otelo",
        description = "Query the logs, traces, and metrics that otelo keeps. Every path but \
            the login and the logout needs the `OTELO_SECRET` of the daemon, as the cookie \
            `otelo_secret` or as `Authorization: Bearer <secret>`."
    ),
    components(schemas(SignalName, SpanGroupRank, SpanSort))
)]
struct OpenApiInfo;

#[derive(Clone)]
pub struct Api {
    storage: Arc<dyn Storage>,
    state: Arc<StateFile>,
    access: ApiAccess,
    shutdown: CancellationToken,
}

fn build_api_routes() -> OpenApiRouter<Api> {
    OpenApiRouter::with_openapi(OpenApiInfo::openapi())
        .routes(routes!(logs::list_logs))
        .routes(routes!(logs::list_log_groups))
        .routes(routes!(logs::count_logs))
        .routes(routes!(traces::list_spans))
        .routes(routes!(traces::list_span_groups))
        .routes(routes!(traces::list_traces))
        .routes(routes!(traces::get_trace))
        .routes(routes!(metrics::list_metrics))
        .routes(routes!(metrics::get_metric_series))
        .routes(routes!(services::list_services))
        .routes(routes!(services::get_service))
        .routes(routes!(catalog::list_attribute_keys))
        .routes(routes!(catalog::complete_query))
        .routes(routes!(
            dashboards::list_dashboards,
            dashboards::create_dashboard
        ))
        .routes(routes!(
            dashboards::get_dashboard,
            dashboards::replace_dashboard,
            dashboards::delete_dashboard
        ))
        .routes(routes!(indexes::list_indexes))
        .routes(routes!(indexes::add_index, indexes::remove_index))
        .routes(routes!(events::stream_events))
        .routes(routes!(auth::log_in))
        .routes(routes!(auth::log_out))
}

#[must_use]
pub fn build_openapi_spec() -> utoipa::openapi::OpenApi {
    build_api_routes().into_openapi()
}

pub fn build_router(api: Api) -> Router {
    let (router, spec) = build_api_routes().with_state(api).split_for_parts();
    router
        .route(
            "/api/openapi.json",
            get(move || async move { Json(spec.clone()) }),
        )
        .route_layer(middleware::from_fn(trace_request))
}

async fn trace_request(request: Request, next: Next) -> Response {
    let route = request
        .extensions()
        .get::<MatchedPath>()
        .map_or_else(|| request.uri().path(), MatchedPath::as_str)
        .to_owned();
    let method = request.method().clone();
    // The OpenTelemetry HTTP conventions name a server span after its method and route.
    let span = tracing::info_span!(
        "request",
        otel.name = format!("{method} {route}"),
        otel.kind = "server",
        http.request.method = %method,
        http.route = route,
        url.path = request.uri().path(),
        url.query = request.uri().query(),
        http.response.status_code = Empty,
    );
    let response = next.run(request).instrument(span.clone()).await;
    // The OpenTelemetry layer keeps an i64 as a number, and a u64 as text.
    span.record(
        "http.response.status_code",
        i64::from(response.status().as_u16()),
    );
    response
}

// The pool has few threads, so a request can wait for one longer than its queries run.
pub(crate) async fn spawn_blocking_in_current_span<T: Send + 'static>(
    work: impl FnOnce() -> T + Send + 'static,
) -> Result<T, tokio::task::JoinError> {
    let span = tracing::Span::current();
    let wait_span = tracing::info_span!("wait for a blocking thread");
    tokio::task::spawn_blocking(move || {
        drop(wait_span);
        let _entered = span.enter();
        work()
    })
    .await
}

pub(crate) struct OpenedRange {
    queries: Box<dyn RangeQueries>,
    range: TimeRange,
}

pub(crate) struct RequestedRange {
    signals: RangeSignals,
    since: Option<String>,
    until: Option<String>,
    default_since: DefaultSince,
}

#[derive(Clone, Copy)]
pub enum RangeSignals {
    One(Signal),
    SpansAndLogs,
}

impl RangeSignals {
    // A range of two signals starts where the shorter retention starts.
    fn oldest_retained_at(self, storage: &dyn Storage) -> i64 {
        match self {
            Self::One(signal) => storage.oldest_retained_at(signal),
            Self::SpansAndLogs => storage
                .oldest_retained_at(Signal::Spans)
                .max(storage.oldest_retained_at(Signal::Logs)),
        }
    }
}

#[derive(Clone, Copy)]
pub enum DefaultSince {
    HourBeforeNow,
    OldestRetained,
}

impl Api {
    #[must_use]
    pub const fn new(
        storage: Arc<dyn Storage>,
        state: Arc<StateFile>,
        access: ApiAccess,
        shutdown: CancellationToken,
    ) -> Self {
        Self {
            storage,
            state,
            access,
            shutdown,
        }
    }

    async fn run_blocking_query<T: Send + 'static>(
        &self,
        query: impl FnOnce(&Self) -> Result<T, ApiError> + Send + 'static,
    ) -> ApiResult<T> {
        let api = self.clone();
        spawn_blocking_in_current_span(move || query(&api))
            .await
            .context("run the query")?
            .map(Json)
    }

    async fn run_range_query<T: Send + 'static>(
        &self,
        requested_range: RequestedRange,
        query: impl FnOnce(OpenedRange) -> Result<T, ApiError> + Send + 'static,
    ) -> ApiResult<T> {
        self.run_blocking_query(move |api| {
            let range = api.resolve_requested_range(
                requested_range.signals,
                requested_range.since.as_deref(),
                requested_range.until.as_deref(),
                requested_range.default_since,
            )?;
            query(api.open_range(range)?)
        })
        .await
    }

    async fn run_limited_range_query<T: Send + 'static>(
        &self,
        requested_range: RequestedRange,
        requested_limit: Option<usize>,
        row_limits: RowLimits,
        query: impl FnOnce(OpenedRange, usize) -> Result<T, ApiError> + Send + 'static,
    ) -> ApiResult<T> {
        self.run_blocking_query(move |api| {
            let range = api.resolve_requested_range(
                requested_range.signals,
                requested_range.since.as_deref(),
                requested_range.until.as_deref(),
                requested_range.default_since,
            )?;
            let limit = check_limit(requested_limit, row_limits)
                .map_err(|error| ApiError::bad_request(&error))?;
            query(api.open_range(range)?, limit)
        })
        .await
    }

    async fn run_retention_query<T: Send + 'static>(
        &self,
        signal: Signal,
        query: impl FnOnce(OpenedRange) -> Result<T, ApiError> + Send + 'static,
    ) -> ApiResult<T> {
        self.run_blocking_query(move |api| {
            let range = api.resolve_requested_range(
                RangeSignals::One(signal),
                None,
                None,
                DefaultSince::OldestRetained,
            )?;
            query(api.open_range(range)?)
        })
        .await
    }

    fn resolve_requested_range(
        &self,
        signals: RangeSignals,
        since: Option<&str>,
        until: Option<&str>,
        default_since: DefaultSince,
    ) -> Result<TimeRange, ApiError> {
        self.resolve_range_within_retention(signals, since, until, default_since)
            .map_err(|error| ApiError::bad_request(&error))
    }

    fn open_range(&self, range: TimeRange) -> Result<OpenedRange, ApiError> {
        let queries = self.storage.open_range(range, QUERY_TIME_LIMIT)?;
        Ok(OpenedRange { queries, range })
    }

    pub fn resolve_range_within_retention(
        &self,
        signals: RangeSignals,
        since: Option<&str>,
        until: Option<&str>,
        default_since: DefaultSince,
    ) -> anyhow::Result<TimeRange> {
        let now = convert_to_unix_nanos(Timestamp::now());
        let until = until.map_or(Ok(now), |text| parse_time(text, now))?;
        let since = match (since, default_since) {
            (Some(text), _) => Some(parse_time(text, now)?),
            (None, DefaultSince::HourBeforeNow) => Some(now - HOUR_NS),
            (None, DefaultSince::OldestRetained) => None,
        };
        ensure!(
            since.is_none_or(|since| since < until),
            "since has to be before until"
        );
        let oldest_retained_at = signals.oldest_retained_at(&*self.storage);
        ensure!(
            oldest_retained_at < until,
            "the range ends before the oldest telemetry otelo keeps"
        );
        let start_at = since.map_or(oldest_retained_at, |since| since.max(oldest_retained_at));
        TimeRange::new(start_at, until)
    }
}
