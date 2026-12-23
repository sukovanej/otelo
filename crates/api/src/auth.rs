use std::str::FromStr;

use anyhow::{Context, ensure};
use axum::Json;
use axum::extract::{Request, State};
use axum::http::header::{AUTHORIZATION, COOKIE, HOST, SET_COOKIE};
use axum::http::{HeaderMap, HeaderValue, Method, StatusCode};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use utoipa::ToSchema;

use crate::Api;
use crate::error::{ApiError, ErrorBody};

const SECRET_COOKIE_NAME: &str = "otelo_secret";

// Browsers keep a cookie for 400 days at most.
const SECRET_COOKIE_MAX_AGE_SECONDS: u32 = 400 * 24 * 3600;

const OPEN_PATHS: [&str; 2] = ["/api/login", "/api/logout"];

#[derive(Clone)]
pub enum ApiAccess {
    WithSecret(ApiSecret),
    Open,
}

// Comparing two hashes takes a time that says nothing about the secret.
#[derive(Clone)]
pub struct ApiSecret {
    hash: [u8; 32],
}

impl ApiSecret {
    fn matches(&self, candidate: &str) -> bool {
        self.hash == hash_secret(candidate)
    }
}

impl FromStr for ApiSecret {
    type Err = anyhow::Error;

    fn from_str(secret: &str) -> anyhow::Result<Self> {
        ensure!(!secret.is_empty(), "the secret is empty");
        ensure!(
            secret.bytes().all(is_cookie_byte),
            "a browser keeps the secret in a cookie, so it can have only ASCII letters, digits, \
             and punctuation other than \" , ; and \\"
        );
        Ok(Self {
            hash: hash_secret(secret),
        })
    }
}

/// The secret that the daemon read from `OTELO_SECRET`.
#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct LoginBody {
    pub secret: String,
}

/// Checks the secret, and sets it as the cookie `otelo_secret`, which
/// the browser then sends with every request.
#[utoipa::path(
    post,
    path = "/api/login",
    request_body = LoginBody,
    responses(
        (status = 204, description = "The secret is in the cookie `otelo_secret`"),
        (status = 401, body = ErrorBody),
    ),
)]
pub async fn log_in(
    State(api): State<Api>,
    headers: HeaderMap,
    Json(login): Json<LoginBody>,
) -> Result<Response, ApiError> {
    match &api.access {
        ApiAccess::Open => return Ok(StatusCode::NO_CONTENT.into_response()),
        ApiAccess::WithSecret(secret) if secret.matches(&login.secret) => {}
        ApiAccess::WithSecret(_) => {
            return Err(ApiError::unauthorized("the secret is wrong".into()));
        }
    }
    let secure = if is_loopback_host(&headers) {
        ""
    } else {
        "; Secure"
    };
    let cookie = format!(
        "{SECRET_COOKIE_NAME}={}; Path=/; HttpOnly; SameSite=Strict; \
         Max-Age={SECRET_COOKIE_MAX_AGE_SECONDS}{secure}",
        login.secret
    );
    let cookie = HeaderValue::from_str(&cookie).context("set the secret as a cookie")?;
    Ok((StatusCode::NO_CONTENT, [(SET_COOKIE, cookie)]).into_response())
}

/// Clears the cookie `otelo_secret`.
#[utoipa::path(
    post,
    path = "/api/logout",
    responses((status = 204, description = "The cookie is cleared")),
)]
pub async fn log_out() -> Response {
    let expired_cookie = HeaderValue::from_str(&format!(
        "{SECRET_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0"
    ))
    .expect("the cookie is ASCII");
    (StatusCode::NO_CONTENT, [(SET_COOKIE, expired_cookie)]).into_response()
}

pub async fn require_secret(State(api): State<Api>, request: Request, next: Next) -> Response {
    let ApiAccess::WithSecret(secret) = &api.access else {
        return next.run(request).await;
    };
    let path = request.uri().path();
    let is_api_path = path == "/api" || path.starts_with("/api/");
    if !is_api_path || (request.method() == Method::POST && OPEN_PATHS.contains(&path)) {
        return next.run(request).await;
    }
    match read_secret(request.headers()) {
        Some(candidate) if secret.matches(candidate) => next.run(request).await,
        Some(_) => ApiError::unauthorized("the secret is wrong".into()).into_response(),
        None => ApiError::unauthorized("the request has no secret".into()).into_response(),
    }
}

fn hash_secret(secret: &str) -> [u8; 32] {
    Sha256::digest(secret.as_bytes()).into()
}

const fn is_cookie_byte(byte: u8) -> bool {
    byte.is_ascii_graphic() && !matches!(byte, b'"' | b',' | b';' | b'\\')
}

fn read_secret(headers: &HeaderMap) -> Option<&str> {
    let bearer_secret = headers
        .get(AUTHORIZATION)
        .and_then(|value| value.to_str().ok()?.strip_prefix("Bearer "));
    let cookie_secret = || {
        headers
            .get_all(COOKIE)
            .iter()
            .filter_map(|value| value.to_str().ok())
            .flat_map(|cookies| cookies.split(';'))
            .find_map(|cookie| {
                cookie
                    .trim()
                    .strip_prefix(SECRET_COOKIE_NAME)?
                    .strip_prefix('=')
            })
    };
    bearer_secret.or_else(cookie_secret).map(str::trim)
}

fn is_loopback_host(headers: &HeaderMap) -> bool {
    let Some(host) = headers.get(HOST).and_then(|host| host.to_str().ok()) else {
        return false;
    };
    let host_name = host
        .rsplit_once(':')
        .filter(|(_, port)| port.bytes().all(|byte| byte.is_ascii_digit()))
        .map_or(host, |(name, _)| name);
    matches!(host_name, "localhost" | "127.0.0.1" | "[::1]")
}
