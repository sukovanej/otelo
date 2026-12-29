use serde::{Deserialize, Serialize};
use utoipa::ToSchema;

/// How far the index has read the journal of each signal. A query answers
/// from the index, so it misses what the index has not read yet.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, ToSchema)]
pub struct Indexing {
    pub logs: SignalIndexing,
    pub spans: SignalIndexing,
    pub metrics: MetricsIndexing,
}

impl Indexing {
    pub const STARTING: Self = Self {
        logs: SignalIndexing::Starting,
        spans: SignalIndexing::Starting,
        metrics: MetricsIndexing::Starting,
    };
}

/// How far the index has read the journal of the logs or the spans.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, ToSchema)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum SignalIndexing {
    /// The indexer has not read the journal yet since the daemon started.
    Starting,
    /// The index is behind the journal, after a start, a rebuild, or a burst.
    CatchingUp {
        /// How much of what the journal received since the catch-up began
        /// the index holds, from 0 to 99.
        indexed_percent: u8,
    },
    /// The index holds what the journal received up to the last second or so.
    CaughtUp,
}

/// How far the index has read the journal of the metrics, and summarized their
/// points by the minute.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, ToSchema)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum MetricsIndexing {
    /// The indexer has not read the journal yet since the daemon started.
    Starting,
    /// The index is behind the journal, after a start, a rebuild, or a burst.
    CatchingUp {
        /// How much of what the journal received since the catch-up began
        /// the index holds, from 0 to 99.
        indexed_percent: u8,
    },
    /// The index holds the points, and summarizes them from the oldest to the
    /// newest. A query that reads the summaries misses the newest points.
    Summarizing {
        /// How much of the time since the summarizing began the summaries
        /// cover, from 0 to 99.
        summarized_percent: u8,
    },
    /// The index holds what the journal received up to the last second or so,
    /// and its summaries are at most a few minutes behind.
    CaughtUp,
}
