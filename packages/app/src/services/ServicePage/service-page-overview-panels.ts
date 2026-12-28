export const OVERVIEW_PANELS = {
  requests: { title: "Requests", description: "HTTP requests the service served, by step" },
  latency: { title: "Latency", description: "Percentiles of the durations of the requests" },
  errorRate: { title: "Error rate", description: "The share of the requests that failed" },
  logs: { title: "Logs", description: "Log lines by level, by step" },
} as const;
