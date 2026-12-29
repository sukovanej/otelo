// Generated from openapi.json by generate.ts; `mise run api:generate`
// writes it again. Do not edit it by hand.

export interface paths {
    "/api/attributes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The attribute keys of the records of a signal and of their resources over
         *     the retention, the most common first, with their types.
         */
        get: operations["list_attribute_keys"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/complete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Suggests the fields, operators, values, and keywords that can go at the
         *     cursor of a query, and describes the field of the term the cursor is in.
         *     The fields and the values come from the records of the range that match
         *     the context: the other terms joined by AND with the term at the cursor,
         *     and `context`. When those records are many, from the newest of them.
         */
        get: operations["complete_query"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/dashboards": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The saved dashboards, the most recently changed first. */
        get: operations["list_dashboards"];
        put?: never;
        /** Saves a new dashboard. */
        post: operations["create_dashboard"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/dashboards/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One saved dashboard. */
        get: operations["get_dashboard"];
        /** Replaces what a saved dashboard shows. */
        put: operations["replace_dashboard"];
        post?: never;
        /** Deletes a saved dashboard, and lists the ones left. */
        delete: operations["delete_dashboard"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The events of the daemon, as server-sent events. The first `indexing`
         *     event comes at once and holds how far the index has read the journal, and
         *     another comes after each change, a second apart at least.
         */
        get: operations["stream_events"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/indexes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** The attributes that have an index. */
        get: operations["list_indexes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/indexes/{signal}/{key}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Indexes an attribute of the logs or of the spans, so a query that
         *     compares it reads only the matching records. The indexer builds
         *     the index within seconds.
         */
        put: operations["add_index"];
        post?: never;
        /** Drops the index of an attribute. */
        delete: operations["remove_index"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Checks the secret, and sets it as the cookie `otelo_secret`, which
         *     the browser then sends with every request.
         */
        post: operations["log_in"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Clears the cookie `otelo_secret`. */
        post: operations["log_out"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/logs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Log lines, newest first. */
        get: operations["list_logs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/logs/counts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The count of the log lines that the query keeps, over the range and in
         *     buckets of one step, and grouped by the values of the `by` names, ranked
         *     by their count of lines in `order`. Each group has its own buckets.
         */
        get: operations["count_logs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/logs/groups": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Log lines grouped by message template, the largest group first. The
         *     template replaces numbers, UUIDs, hex IDs, and quoted strings with
         *     placeholders.
         */
        get: operations["list_log_groups"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/metrics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The series that have points in the range and that the query keeps, by
         *     name. The query reads `name`, `service`, `kind`, `unit`, the attributes, and
         *     the resource.
         */
        get: operations["list_metrics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/metrics/{name}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The series of one metric, or the groups of them, each in buckets of one
         *     step with the count, the minimum, the average, the maximum, and the last
         *     value, the rate of a counter, and the distribution of a histogram.
         */
        get: operations["get_metric_series"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/services": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The services that sent spans or logs in the range, the most requests
         *     first. A request is a span of the server kind with
         *     `http.request.method`. Each service has its requests and its logs over
         *     the range and in buckets of one step, and the count of its spans.
         */
        get: operations["list_services"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/services/{name}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * One service: its requests and logs over the range and in buckets of one
         *     step. A service without telemetry in the range has none of either.
         */
        get: operations["get_service"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/spans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Spans in the order of `sort`, newest first when it is missing. */
        get: operations["list_spans"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/spans/groups": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * The spans that the query keeps, grouped by the values of the `by` names,
         *     ranked by `rank` in `order`, the most time first when both are missing. Each group has the count, the failures, the total
         *     time, and the latency percentiles of its spans, and the name and the
         *     attributes of its newest span. The answer has the same numbers for all the
         *     spans, over the range and in buckets of one step.
         */
        get: operations["list_span_groups"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/traces": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Traces with a span that the query keeps, by their root span, in the order of
         *     `sort`, newest first when it is missing.
         */
        get: operations["list_traces"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/traces/{trace_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** One trace: its spans by start time, and the logs that carry its ID. */
        get: operations["get_trace"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Attribute: {
            /**
             * Format: int64
             * @description How many records have the key. For resources and series, how many
             *     resources and series.
             */
            count: number;
            /** @description Whether the key has an index. */
            indexed: boolean;
            key: string;
            /**
             * @description The JSON type of the values: `string`, `int`, `float`, `bool`,
             *     `array`, `object`, or `mixed`.
             */
            type: components["schemas"]["ValueType"];
        };
        /** @description The attribute keys of a signal, over the retention of the signal. */
        AttributeKeys: {
            /**
             * @description The attributes of the records: of the logs, the spans, or the attributes
             *     of the series.
             */
            record: components["schemas"]["Attribute"][];
            /** @description The attributes of the resources that sent them. */
            resource: components["schemas"]["Attribute"][];
        };
        /**
         * @description The value of an attribute: the `AnyValue` of OpenTelemetry.
         *
         *     Bytes arrive as a base64 string, as OTLP/JSON writes them, so they read
         *     back as a string. A double that JSON cannot hold, such as NaN, is a string
         *     too.
         */
        AttributeValue: null | boolean | number | string | ArrayOfAttributeValue | components["schemas"]["Attributes"];
        /** @description Attributes by key, in the order of their keys. */
        Attributes: {
            [key: string]: components["schemas"]["AttributeValue"];
        };
        /** @description The points of one series or group in one step. */
        Bucket: {
            /** Format: double */
            avg: number;
            change: components["schemas"]["BucketChange"];
            /** Format: int64 */
            count: number;
            /**
             * Format: double
             * @description The value of the newest point. In a group, the newest points of its
             *     series combined.
             */
            last: number;
            /** Format: double */
            max: number;
            /** Format: double */
            min: number;
            /**
             * Format: date-time
             * @description The start of the bucket.
             */
            start_at: string;
        };
        /**
         * @description What the points of a step say beyond their values.
         *
         *     `none` for a gauge and an updown, and for a step with only the first
         *     point of a cumulative series, which has nothing to count from. `rate` is
         *     how much a counter grew per second: its increase between neighbouring
         *     points, over the time between them. A value that goes down is a restart,
         *     and the increase counts from zero. `distribution` is the merged buckets
         *     of a histogram with percentile estimates.
         */
        BucketChange: {
            /** @enum {string} */
            kind: "none";
        } | {
            /** @enum {string} */
            kind: "rate";
            /** Format: double */
            per_second: number;
        } | (components["schemas"]["Distribution"] & {
            /** @enum {string} */
            kind: "distribution";
        });
        /**
         * @description How a time series draws its values: lines, lines over a filled area, or
         *     stacked bars.
         * @enum {string}
         */
        ChartKind: "line" | "area" | "bar";
        /**
         * @description What the text of a suggestion is.
         * @enum {string}
         */
        CompletionKind: "field" | "operator" | "value" | "keyword";
        /** @description What can go at the cursor of a query, and what the field there holds. */
        Completions: {
            field: components["schemas"]["FieldBody"] | null;
            suggestions: components["schemas"]["SuggestionBody"][];
        };
        /** @description A saved dashboard. */
        Dashboard: {
            /** Format: date-time */
            created_at: string;
            definition: components["schemas"]["DashboardDefinition"];
            id: components["schemas"]["DashboardId"];
            /** Format: date-time */
            updated_at: string;
        };
        /**
         * @description What a dashboard shows: its name, its description, and its widgets, no two
         *     of which overlap on the grid.
         */
        DashboardDefinition: {
            /** @description Up to 1000 characters. */
            description: string;
            /** @description The name, without the spaces around it; 1 to 200 characters. */
            name: string;
            /** @description Up to 100 widgets. */
            widgets: components["schemas"]["Widget"][];
        };
        /**
         * Format: int64
         * @description The ID of a saved dashboard.
         */
        DashboardId: number;
        /** @description The saved dashboards, the most recently changed first. */
        DashboardList: {
            dashboards: components["schemas"]["DashboardSummary"][];
        };
        /** @description A saved dashboard without its widgets. */
        DashboardSummary: {
            /** Format: date-time */
            created_at: string;
            description: string;
            id: components["schemas"]["DashboardId"];
            name: string;
            /** Format: date-time */
            updated_at: string;
            /** Format: int32 */
            widget_count: number;
        };
        /**
         * @description The values a histogram series recorded in one time step: its points
         *     merged, with the increases of cumulative points.
         */
        Distribution: {
            /**
             * @description The upper bounds of the buckets. The last bucket has no upper bound.
             *     An exponential histogram gets the bounds of its buckets, joined until
             *     64 of them are left.
             */
            bounds: number[];
            /** Format: int64 */
            count: number;
            counts: number[];
            percentiles: components["schemas"]["Percentiles"] | null;
            /** Format: double */
            sum: number | null;
        };
        /** @description The body of every error response. */
        ErrorBody: {
            error: string;
        };
        /** @description A field of a query: where it comes from, its type, and its values. */
        FieldBody: components["schemas"]["FieldOriginBody"] & {
            /** @description How many distinct values the daemon knows. */
            distinct_values: number;
            /**
             * @description Whether the field has more distinct values than the daemon keeps, so
             *     `distinct_values` counts only some of them.
             */
            has_more_values_than_listed: boolean;
            /** @description The field as a query writes it. */
            name: string;
            /**
             * @description The type of the values. Of an attribute: `string`, `int`, `float`,
             *     `bool`, `array`, `object`, or `mixed`. Of a built-in field: `string`,
             *     `bool`, or `duration`.
             */
            type: components["schemas"]["ValueType"];
            /**
             * @description The values, the most common first, and 10 at most. For a built-in
             *     field with fixed values, those, in their order.
             */
            values: components["schemas"]["FieldValueBody"][];
        };
        /**
         * @description Where a field comes from: the query language, the attributes of the
         *     records, or the attributes of their resources.
         */
        FieldOriginBody: {
            /** @description What the field holds. */
            description: string;
            /** @enum {string} */
            source: "builtin";
        } | {
            /**
             * Format: int64
             * @description How many records have the attribute.
             */
            count: number;
            /** @enum {string} */
            source: "attribute";
        } | {
            /**
             * Format: int64
             * @description How many resources have the attribute.
             */
            count: number;
            /** @enum {string} */
            source: "resource";
        };
        FieldValueBody: {
            /**
             * Format: int64
             * @description How many records have the value. Missing for the fixed values of a
             *     built-in field.
             */
            count: number | null;
            /** @description The value as a query writes it. */
            text: string;
        };
        /**
         * @description What a group holds.
         *
         *     `series` is one series, when the query groups by nothing. `values` is
         *     the series that have these values of the names of `by`, and a name that
         *     the series lack is missing. `other` is the groups past `top`.
         */
        GroupKey: {
            attributes: components["schemas"]["Attributes"];
            /** @description The attributes of the resource that sends the series. */
            resource: components["schemas"]["Attributes"];
            service: string;
            /** @enum {string} */
            type: "series";
        } | {
            series_count: number;
            /** @enum {string} */
            type: "values";
            values: components["schemas"]["Attributes"];
        } | {
            group_count: number;
            series_count: number;
            /** @enum {string} */
            type: "other";
        };
        /** @description A query and the names to group what it reads by. */
        GroupedQuery: {
            /**
             * @description The names to group by, as a query writes them, such as `service` or
             *     `http.route`. Everything is one group when empty.
             */
            by: string[];
            query: components["schemas"]["WidgetQuery"];
        };
        IndexBody: {
            key: string;
            /** @description `logs` or `spans`. */
            signal: components["schemas"]["IndexedSignal"];
        };
        /** @description The attributes that have an index. */
        IndexList: {
            indexes: components["schemas"]["IndexBody"][];
        };
        /**
         * @description The kind of record whose attributes can have an index, as the API names
         *     it.
         * @enum {string}
         */
        IndexedSignal: "logs" | "spans";
        /**
         * @description How far the index has read the journal of each signal. A query answers
         *     from the index, so it misses what the index has not read yet.
         */
        Indexing: {
            logs: components["schemas"]["SignalIndexing"];
            metrics: components["schemas"]["MetricsIndexing"];
            spans: components["schemas"]["SignalIndexing"];
        };
        /** @description Percentiles of durations, in nanoseconds. */
        Latency: {
            /** Format: int64 */
            p50: number;
            /** Format: int64 */
            p95: number;
            /** Format: int64 */
            p99: number;
        };
        /** @description The lines of one step. */
        LogCountBucket: {
            /** Format: int64 */
            count: number;
            /**
             * Format: date-time
             * @description The start of the step.
             */
            start_at: string;
        };
        /** @description The lines that share the values of the grouping fields. */
        LogCountGroup: {
            /** @description The lines of the group in every step, oldest first. */
            buckets: components["schemas"]["LogCountBucket"][];
            /** Format: int64 */
            count: number;
            /**
             * @description The values of the grouping fields, by the fields as a query writes
             *     them, such as `service`. A `level` is its name in lower case, such as
             *     `warn`. A field the lines lack is missing.
             */
            values: components["schemas"]["Attributes"];
        };
        /**
         * @description The log lines a query keeps in a range, counted over the range and by
         *     step, and grouped by the values of some fields, the most lines first.
         */
        LogCounts: {
            /** @description The lines of every step, oldest first. */
            buckets: components["schemas"]["LogCountBucket"][];
            /**
             * Format: int64
             * @description Every line the query keeps.
             */
            count: number;
            /** Format: date-time */
            end_at: string;
            groups: components["schemas"]["LogCountGroup"][];
            /**
             * Format: date-time
             * @description The range, after the retention capped it.
             */
            start_at: string;
            /**
             * Format: int64
             * @description The length of a bucket in nanoseconds.
             */
            step_ns: number;
            /**
             * @description More groups match than the limit let through, which kept the ones
             *     with the most lines.
             */
            truncated: boolean;
            /** @description The attributes the query compares that have no index. */
            unindexed: string[];
        };
        LogGroup: {
            /** Format: int64 */
            count: number;
            /** Format: date-time */
            first_at: string;
            /** Format: date-time */
            last_at: string;
            /** @description Up to three different bodies, newest first. */
            samples: string[];
            services: string[];
            /**
             * Format: int32
             * @description The highest severity number in the group.
             */
            severity: number;
            /**
             * @description The body with numbers, UUIDs, hex IDs, and quoted strings replaced by
             *     placeholders.
             */
            template: string;
        };
        /** @description Log lines grouped by message template, the largest group first. */
        LogGroups: {
            groups: components["schemas"]["LogGroup"][];
            /**
             * @description The range has more lines than the grouping reads, so the groups count
             *     only the newest ones.
             */
            partial: boolean;
            /**
             * Format: int64
             * @description How many lines the groups count.
             */
            scanned: number;
            /** @description More groups exist than the limit let through. */
            truncated: boolean;
            /** @description The attributes the query compares that have no index. */
            unindexed: string[];
        };
        LogLine: {
            attributes: components["schemas"]["Attributes"];
            body: string;
            /** Format: date-time */
            logged_at: string;
            /** @description The attributes of the resource that sent the line. */
            resource: components["schemas"]["Attributes"];
            service: string;
            /**
             * Format: int32
             * @description The OpenTelemetry severity number, from 1 (TRACE) to 24 (FATAL), or 0
             *     when the source set none.
             */
            severity: number;
            span_id: string | null;
            trace_id: string | null;
        };
        /** @description The secret that the daemon read from `OTELO_SECRET`. */
        LoginBody: {
            secret: string;
        };
        /** @description Log lines, newest first. */
        Logs: {
            logs: components["schemas"]["LogLine"][];
            /**
             * @description The `after` of the request for the next page. Null when no more lines
             *     match.
             */
            next: string | null;
            /**
             * @description The attributes the query compares that have no index, so it read every
             *     line in the range.
             */
            unindexed: string[];
        };
        /**
         * @description The number a widget takes of the points of a metric in a step. `avg`,
         *     `min`, `max`, and `last` fit a gauge and an updown, `rate` a counter, and
         *     the percentiles a histogram.
         * @enum {string}
         */
        MetricAggregation: "avg" | "min" | "max" | "last" | "rate" | "p50" | "p90" | "p99";
        /**
         * @description How the points of a series combine over time.
         *
         *     A `gauge` is a value at an instant, such as a CPU share. An `updown` is a
         *     level that goes up and down, such as the memory in use, and the series of
         *     one metric add up. A `counter` is a total that only grows, such as the
         *     bytes sent, and a chart shows its rate. A `histogram` is the distribution
         *     of many values, such as request durations. A `counter` and a `histogram`
         *     have a temporality.
         */
        MetricKind: {
            /** @enum {string} */
            kind: "gauge";
        } | {
            /** @enum {string} */
            kind: "updown";
        } | {
            /** @enum {string} */
            kind: "counter";
            temporality: components["schemas"]["Temporality"];
        } | {
            /** @enum {string} */
            kind: "histogram";
            temporality: components["schemas"]["Temporality"];
        };
        /** @description The series in a range, by name. */
        MetricList: {
            series: components["schemas"]["SeriesInfo"][];
            /** @description More series exist than the limit let through. */
            truncated: boolean;
        };
        /**
         * @description The series of one metric, or the groups of them, each in buckets of one
         *     step.
         */
        MetricSeries: {
            /** Format: date-time */
            end_at: string;
            /**
             * @description The highest value over the range first: the average of a gauge and an
             *     updown, the rate of a counter, and the sum of the values of a
             *     histogram. The group `other` comes last.
             */
            groups: components["schemas"]["SeriesGroup"][];
            name: string;
            resolution: components["schemas"]["Resolution"];
            /**
             * Format: date-time
             * @description The range, after the retention capped it.
             */
            start_at: string;
            /**
             * Format: int64
             * @description The length of a bucket. A query of the summaries by the minute or by
             *     the hour rounds the step up to whole minutes or hours.
             */
            step_ns: number;
            /**
             * @description More groups match than the limit let through, or the metric has more
             *     series than a query reads.
             */
            truncated: boolean;
        };
        /**
         * @description How far the index has read the journal of the metrics, and summarized their
         *     points by the minute.
         */
        MetricsIndexing: {
            /** @enum {string} */
            state: "starting";
        } | {
            /**
             * Format: int32
             * @description How much of what the journal received since the catch-up began
             *     the index holds, from 0 to 99.
             */
            indexed_percent: number;
            /** @enum {string} */
            state: "catching_up";
        } | {
            /** @enum {string} */
            state: "summarizing";
            /**
             * Format: int32
             * @description How much of the time since the summarizing began the summaries
             *     cover, from 0 to 99.
             */
            summarized_percent: number;
        } | {
            /** @enum {string} */
            state: "caught_up";
        };
        /** @description Percentiles of the values a histogram recorded. */
        Percentiles: {
            /** Format: double */
            p50: number;
            /** Format: double */
            p90: number;
            /** Format: double */
            p99: number;
        };
        /**
         * @description Which end of a ranking comes first: the groups with the `highest` number, or
         *     the ones with the `lowest`.
         * @enum {string}
         */
        RankOrder: "highest" | "lowest";
        /**
         * @description Which points a metric query reads.
         *
         *     `raw` is the points as they arrived. `1m` and `1h` are their summaries
         *     by the minute and by the hour, which a long range reads in fewer rows.
         * @enum {string}
         */
        Resolution: "raw" | "1m" | "1h";
        /**
         * @description One series, or the series of a group combined in each step.
         *
         *     A gauge takes their average, an updown and a counter add up, and a
         *     histogram merges its buckets. The minimum and the maximum of series that
         *     add up are the sums of theirs, since their points do not line up in time.
         */
        SeriesGroup: components["schemas"]["MetricKind"] & {
            /** @description The buckets that have points, oldest first. */
            buckets: components["schemas"]["Bucket"][];
            key: components["schemas"]["GroupKey"];
            unit: string;
        };
        SeriesInfo: components["schemas"]["MetricKind"] & {
            attributes: components["schemas"]["Attributes"];
            name: string;
            /** @description The attributes of the resource that sends the series. */
            resource: components["schemas"]["Attributes"];
            service: string;
            unit: string;
        };
        /** @description One service in a range: its stats over time. */
        Service: {
            /** @description Every step of the range, oldest first. */
            buckets: components["schemas"]["ServiceBucket"][];
            /** Format: date-time */
            end_at: string;
            /**
             * @description The attributes of the resource of the newest log or span of the
             *     service, preferring a resource that has any. Empty when the service
             *     sent no log or span.
             */
            resource: components["schemas"]["Attributes"];
            service: string;
            /**
             * Format: date-time
             * @description The range, after the retention capped it.
             */
            start_at: string;
            stats: components["schemas"]["ServiceStats"];
            /**
             * Format: int64
             * @description The length of a bucket in nanoseconds.
             */
            step_ns: number;
        };
        /** @description The requests and the logs of a service in one step. */
        ServiceBucket: {
            /** Format: int64 */
            error_logs: number;
            /** Format: int64 */
            logs: number;
            requests: components["schemas"]["SpanStats"];
            /**
             * Format: date-time
             * @description The start of the step.
             */
            start_at: string;
        };
        /**
         * @description The requests and the logs of a service in a range. A request is a span of
         *     the server kind with `http.request.method`.
         */
        ServiceStats: {
            /**
             * Format: int64
             * @description The logs of the error level and above.
             */
            error_logs: number;
            /** Format: int64 */
            logs: number;
            requests: components["schemas"]["SpanStats"];
            /**
             * Format: int64
             * @description Every span of the service, of any kind.
             */
            spans: number;
        };
        ServiceSummary: {
            /** @description Every step of the range, oldest first. */
            buckets: components["schemas"]["ServiceBucket"][];
            /**
             * @description The attributes of the resource of the newest log or span of the
             *     service, preferring a resource that has any, such as
             *     `telemetry.sdk.language`.
             */
            resource: components["schemas"]["Attributes"];
            service: string;
            stats: components["schemas"]["ServiceStats"];
        };
        /** @description The services that sent spans or logs in a range, the busiest first. */
        Services: {
            /** Format: date-time */
            end_at: string;
            services: components["schemas"]["ServiceSummary"][];
            /**
             * Format: date-time
             * @description The range, after the retention capped it.
             */
            start_at: string;
            /**
             * Format: int64
             * @description The length of a bucket in nanoseconds.
             */
            step_ns: number;
            /** @description More services sent telemetry than the limit let through. */
            truncated: boolean;
        };
        /**
         * @description The kind of record a query reads, as the API names it.
         * @enum {string}
         */
        Signal: "logs" | "spans" | "metrics";
        /** @description How far the index has read the journal of the logs or the spans. */
        SignalIndexing: {
            /** @enum {string} */
            state: "starting";
        } | {
            /**
             * Format: int32
             * @description How much of what the journal received since the catch-up began
             *     the index holds, from 0 to 99.
             */
            indexed_percent: number;
            /** @enum {string} */
            state: "catching_up";
        } | {
            /** @enum {string} */
            state: "caught_up";
        };
        /** @description The spans of one step. */
        SpanBucket: {
            spans: components["schemas"]["SpanStats"];
            /**
             * Format: date-time
             * @description The start of the step.
             */
            start_at: string;
        };
        /** @description Something that happened at one time in a span, such as an exception. */
        SpanEvent: {
            attributes: components["schemas"]["Attributes"];
            name: string;
            /**
             * Format: int64
             * @description Nanoseconds since the Unix epoch.
             */
            occurred_at: number;
        };
        /** @description The spans that share the values of the grouping fields. */
        SpanGroup: {
            /** @description The attributes of its newest span. */
            attributes: components["schemas"]["Attributes"];
            /**
             * @description The spans of the group in every step, oldest first, when
             *     `group_buckets` asked for them.
             */
            buckets: components["schemas"]["SpanBucket"][] | null;
            /** @description The span name of its newest span. */
            name: string;
            spans: components["schemas"]["SpanStats"];
            /**
             * @description The values of the grouping fields, by the fields as a query writes
             *     them, such as `http.route`. A field the spans lack is missing.
             */
            values: components["schemas"]["Attributes"];
        };
        /**
         * @description The number span groups rank by: the total `time` of their spans, their
         *     `count`, their `errors`, their `error_rate`, or a percentile of their
         *     durations.
         * @enum {string}
         */
        SpanGroupRank: "time" | "count" | "errors" | "error_rate" | "p50" | "p95" | "p99";
        /**
         * @description The spans a query keeps in a range, grouped by the values of some fields,
         *     the most time first.
         */
        SpanGroups: {
            /** @description The spans of every step, oldest first. */
            buckets: components["schemas"]["SpanBucket"][];
            /** Format: date-time */
            end_at: string;
            groups: components["schemas"]["SpanGroup"][];
            /** @description Every span the query keeps. */
            spans: components["schemas"]["SpanStats"];
            /**
             * Format: date-time
             * @description The range, after the retention capped it.
             */
            start_at: string;
            /**
             * Format: int64
             * @description The length of a bucket in nanoseconds.
             */
            step_ns: number;
            /**
             * @description More groups match than the limit let through, which kept the ones
             *     with the most time.
             */
            truncated: boolean;
            /** @description The attributes the query compares that have no index. */
            unindexed: string[];
        };
        /**
         * @description The number a widget takes of spans: their count, their count per second,
         *     their failures, the share of them that failed, or a percentile of their
         *     durations.
         * @enum {string}
         */
        SpanMeasure: "count" | "rate" | "errors" | "error_rate" | "p50" | "p95" | "p99";
        /**
         * @description The order of a list of spans, or of traces by their root span.
         * @enum {string}
         */
        SpanSort: "newest" | "oldest" | "longest" | "shortest";
        /** @description The count, the failures, and the durations of some spans. */
        SpanStats: {
            /** Format: int64 */
            count: number;
            /**
             * Format: int64
             * @description The failed ones.
             */
            errors: number;
            latency: components["schemas"]["Latency"] | null;
            /**
             * Format: int64
             * @description Their durations added up.
             */
            total_ns: number;
        };
        /** @description Spans, in the order the request asked for. */
        Spans: {
            /**
             * @description The `after` of the request for the next page. Null when no more spans
             *     match.
             */
            next: string | null;
            spans: components["schemas"]["TraceSpan"][];
            /** @description The attributes the query compares that have no index. */
            unindexed: string[];
        };
        SuggestionBody: {
            /**
             * @description The type of a field and how many records have it, or how many records
             *     have a value.
             */
            detail: string | null;
            end: number;
            kind: components["schemas"]["CompletionKind"];
            start: number;
            /** @description The text to put in place of the characters from `start` to `end`. */
            text: string;
        };
        /**
         * @description What a point of a series counts: `cumulative` since the series started, or
         *     `delta` since the point before.
         * @enum {string}
         */
        Temporality: "cumulative" | "delta";
        /** @description One trace: its spans by start time, and the logs that carry its ID. */
        Trace: {
            /** @description Newest first. */
            logs: components["schemas"]["LogLine"][];
            spans: components["schemas"]["TraceSpan"][];
            trace_id: string;
            /** @description The trace has more spans or logs than the limit let through. */
            truncated: boolean;
        };
        TraceSpan: {
            attributes: components["schemas"]["Attributes"];
            /** Format: int64 */
            duration_ns: number;
            events: components["schemas"]["SpanEvent"][];
            /**
             * Format: int32
             * @description The OpenTelemetry span kind.
             */
            kind: number;
            name: string;
            parent_span_id: string | null;
            /** @description The attributes of the resource that sent the span. */
            resource: components["schemas"]["Attributes"];
            service: string;
            span_id: string;
            /** Format: date-time */
            started_at: string;
            /**
             * Format: int32
             * @description The OpenTelemetry status code: 2 when the span failed.
             */
            status: number;
            trace_id: string;
        };
        TraceSummary: {
            /** @description The attributes of the root span, such as `http.route`. */
            attributes: components["schemas"]["Attributes"];
            /** Format: int64 */
            duration_ns: number;
            /** @description Whether a span of the trace failed. */
            error: boolean;
            /**
             * Format: int32
             * @description The OpenTelemetry span kind of the root span.
             */
            kind: number;
            /** @description The name of the root span. */
            name: string;
            /** @description The attributes of the resource that sent the root span. */
            resource: components["schemas"]["Attributes"];
            service: string;
            /** Format: int64 */
            spans: number;
            /**
             * Format: date-time
             * @description The start of the root span.
             */
            started_at: string;
            trace_id: string;
        };
        /** @description Traces by their root span, in the order the request asked for. */
        Traces: {
            /**
             * @description The `after` of the request for the next page. Null when no more traces
             *     match.
             */
            next: string | null;
            traces: components["schemas"]["TraceSummary"][];
            /** @description The attributes the query compares that have no index. */
            unindexed: string[];
        };
        /**
         * @description The type of the values of a field. `mixed` when the values of an
         *     attribute have more than one type, and `duration` only for a built-in
         *     field.
         * @enum {string}
         */
        ValueType: "null" | "bool" | "int" | "float" | "string" | "array" | "object" | "mixed" | "duration";
        /** @description One tile of a dashboard. */
        Widget: {
            display: components["schemas"]["WidgetDisplay"];
            layout: components["schemas"]["WidgetLayout"];
            title: string;
        };
        /**
         * @description What a widget draws.
         *
         *     `timeseries` charts each query over the range, a line per group. `value`
         *     is one number over the range, with its trend. `toplist` ranks the groups
         *     of one query. `note` is text.
         */
        WidgetDisplay: {
            chart: components["schemas"]["ChartKind"];
            /** @enum {string} */
            kind: "timeseries";
            queries: components["schemas"]["GroupedQuery"][];
        } | {
            /** @enum {string} */
            kind: "value";
            query: components["schemas"]["WidgetQuery"];
        } | {
            /** @enum {string} */
            kind: "toplist";
            /**
             * Format: int32
             * @description The most groups to rank.
             */
            limit: number;
            /**
             * @description Whether the groups with the `highest` number come first, or the
             *     `lowest`. `highest` when missing.
             */
            order?: components["schemas"]["RankOrder"];
            query: components["schemas"]["GroupedQuery"];
        } | {
            /** @enum {string} */
            kind: "note";
            text: string;
        };
        /**
         * @description The area a widget takes on the grid of 12 columns of a wide screen.
         *
         *     A narrower screen has a grid of 6 or 2 columns, and the browser derives the
         *     places there from these. A row has the same height on every screen.
         */
        WidgetLayout: {
            /**
             * Format: int32
             * @description The first column of the widget, from 0 at the left.
             */
            column: number;
            /**
             * Format: int32
             * @description The rows the widget spans.
             */
            height: number;
            /**
             * Format: int32
             * @description The first row of the widget, from 0 at the top.
             */
            row: number;
            /**
             * Format: int32
             * @description The columns the widget spans.
             */
            width: number;
        };
        /**
         * @description The telemetry a widget reads, and the number it takes of it.
         *
         *     `spans` and `logs` read the records that `filter` keeps, in the query
         *     language of their signal. `metrics` reads the series of the metric
         *     `name` that `filter` keeps.
         */
        WidgetQuery: {
            filter: string;
            measure: components["schemas"]["SpanMeasure"];
            /** @enum {string} */
            signal: "spans";
        } | {
            filter: string;
            /** @enum {string} */
            signal: "logs";
        } | {
            aggregation: components["schemas"]["MetricAggregation"];
            filter: string;
            name: string;
            /** @enum {string} */
            signal: "metrics";
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    list_attribute_keys: {
        parameters: {
            query: {
                signal: components["schemas"]["Signal"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AttributeKeys"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    complete_query: {
        parameters: {
            query: {
                signal: components["schemas"]["Signal"];
                /** @description The query as typed so far. */
                q?: string;
                /**
                 * @description The position of the cursor in the query, in characters. The end of the
                 *     query when missing.
                 */
                cursor?: number;
                /**
                 * @description The start of the range the suggestions come from: a duration before
                 *     now, such as `1h`, or an RFC 3339 timestamp. The whole retention when
                 *     missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /**
                 * @description Terms that the records the suggestions come from match too, besides
                 *     the terms of `q` joined by AND with the one at the cursor, such as
                 *     `name = "http.server.request.duration"`.
                 */
                context?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Completions"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    list_dashboards: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DashboardList"];
                };
            };
        };
    };
    create_dashboard: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DashboardDefinition"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Dashboard"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    get_dashboard: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The ID of the dashboard */
                id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Dashboard"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    replace_dashboard: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The ID of the dashboard */
                id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DashboardDefinition"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Dashboard"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    delete_dashboard: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The ID of the dashboard */
                id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DashboardList"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    stream_events: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description An `indexing` event of the JSON of `Indexing` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "text/event-stream": components["schemas"]["Indexing"];
                };
            };
        };
    };
    list_indexes: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IndexList"];
                };
            };
        };
    };
    add_index: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description `logs` or `spans` */
                signal: components["schemas"]["IndexedSignal"];
                /** @description The attribute key, such as `user.id` */
                key: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IndexList"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    remove_index: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description `logs` or `spans` */
                signal: components["schemas"]["IndexedSignal"];
                /** @description The attribute key, such as `user.id` */
                key: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IndexList"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    log_in: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoginBody"];
            };
        };
        responses: {
            /** @description The secret is in the cookie `otelo_secret` */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    log_out: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The cookie is cleared */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    list_logs: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most rows to return, from 1 to 1000. */
                limit?: number;
                /**
                 * @description The `next` of the page before, to return the page after it. The first
                 *     page when missing.
                 */
                after?: string;
                /**
                 * @description The lines to keep, such as `level >= warn AND service = "api"`. Every line
                 *     when missing.
                 */
                q?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Logs"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    count_logs: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most groups to return. */
                limit?: number;
                /** @description The lines to count, such as `level >= warn`. Every line when missing. */
                q?: string;
                /**
                 * @description The names to group the lines by, separated by commas: attributes,
                 *     `service`, `level`, or `resource.<key>`. All lines are one group when
                 *     missing.
                 */
                by?: string;
                /**
                 * @description The length of a bucket, such as `1m`. One that makes 120 buckets at
                 *     most when missing.
                 */
                step?: string;
                /**
                 * @description Which groups come first and stay within the limit: the ones with the
                 *     `highest` count of lines or the `lowest`. `highest` when missing.
                 */
                order?: components["schemas"]["RankOrder"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LogCounts"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    list_log_groups: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most rows to return. */
                limit?: number;
                /**
                 * @description The records to keep, such as `http.route = "/matches" OR user.id = 7`.
                 *     Every record when missing.
                 */
                q?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LogGroups"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    list_metrics: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most rows to return. */
                limit?: number;
                /**
                 * @description The records to keep, such as `http.route = "/matches" OR user.id = 7`.
                 *     Every record when missing.
                 */
                q?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MetricList"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    get_metric_series: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most series to return. */
                limit?: number;
                /**
                 * @description The series to keep, by their attributes and resource, such as
                 *     `state = used`. Every series of the metric when missing.
                 */
                q?: string;
                /**
                 * @description The length of a bucket, such as `1m`. One that makes 120 buckets at
                 *     most when missing.
                 */
                step?: string;
                /**
                 * @description Which points to read: `raw`, `1m`, or `1h`. When missing, the raw
                 *     points for a range of 6 hours at most, the summaries by the hour for
                 *     a longer one whose step is a whole number of hours and for one of more
                 *     than 14 days, and the summaries by the minute for the rest. The
                 *     summaries by the hour take the minutes of an hour that the range cuts
                 *     or that is not summarized yet.
                 */
                resolution?: components["schemas"]["Resolution"];
                /**
                 * @description The names to group the series by, separated by commas: attributes,
                 *     `service`, or `resource.<key>`, such as `http.route,resource.host.name`.
                 *     The series with the same values of them combine into one group. Each
                 *     series is its own group when missing.
                 */
                by?: string;
                /**
                 * @description Keep the N groups that come first in `order`, and combine the rest into
                 *     one group `other`.
                 */
                top?: number;
                /**
                 * @description Which groups come first and `top` keeps: the ones with the `highest`
                 *     value over the range or the `lowest`. `highest` when missing.
                 */
                order?: components["schemas"]["RankOrder"];
            };
            header?: never;
            path: {
                /** @description The name of the metric */
                name: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MetricSeries"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    list_services: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most services to return. */
                limit?: number;
                /**
                 * @description The length of a bucket, such as `1m`. One that makes 60 buckets at
                 *     most when missing.
                 */
                step?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Services"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    get_service: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /**
                 * @description The length of a bucket, such as `1m`. One that makes 120 buckets at
                 *     most when missing.
                 */
                step?: string;
            };
            header?: never;
            path: {
                /** @description The name of the service */
                name: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Service"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    list_spans: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most rows to return, from 1 to 1000. */
                limit?: number;
                /**
                 * @description The `next` of the page before, to return the page after it. The first
                 *     page when missing.
                 */
                after?: string;
                /**
                 * @description The spans to keep, such as `service = "api" AND duration > 500ms`. Every
                 *     span when missing.
                 */
                q?: string;
                /**
                 * @description The order: `newest` or `oldest` by start, `longest` or `shortest` by
                 *     duration. A trace goes by its root span. `newest` when missing.
                 */
                sort?: components["schemas"]["SpanSort"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Spans"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    list_span_groups: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most groups to return. */
                limit?: number;
                /**
                 * @description The spans to keep, such as `service = "api" AND kind = server`. Every span
                 *     when missing.
                 */
                q?: string;
                /**
                 * @description The names to group the spans by, separated by commas: attributes,
                 *     `service`, `name`, or `resource.<key>`, such as
                 *     `http.request.method,http.route`. All spans are one group when
                 *     missing.
                 */
                by?: string;
                /**
                 * @description The length of a bucket, such as `1m`. One that makes 120 buckets at
                 *     most when missing.
                 */
                step?: string;
                /** @description Count the spans of each group in buckets too. False when missing. */
                group_buckets?: boolean;
                /**
                 * @description The number the groups rank by: `time`, `count`, `errors`,
                 *     `error_rate`, `p50`, `p95`, or `p99`. `time` when missing.
                 */
                rank?: components["schemas"]["SpanGroupRank"];
                /**
                 * @description Which groups come first and stay within the limit: the ones with the
                 *     `highest` number of `rank` or the `lowest`. `highest` when missing.
                 */
                order?: components["schemas"]["RankOrder"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SpanGroups"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    list_traces: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. One hour before `until` when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most rows to return, from 1 to 1000. */
                limit?: number;
                /**
                 * @description The `next` of the page before, to return the page after it. The first
                 *     page when missing.
                 */
                after?: string;
                /**
                 * @description The spans to keep, such as `service = "api" AND duration > 500ms`. Every
                 *     span when missing.
                 */
                q?: string;
                /**
                 * @description The order: `newest` or `oldest` by start, `longest` or `shortest` by
                 *     duration. A trace goes by its root span. `newest` when missing.
                 */
                sort?: components["schemas"]["SpanSort"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Traces"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    get_trace: {
        parameters: {
            query?: {
                /**
                 * @description The start of the range: a duration before now, such as `1h`, or an
                 *     RFC 3339 timestamp. The whole retention when missing.
                 */
                since?: string;
                /** @description The end of the range, in the form of `since`. Now when missing. */
                until?: string;
                /** @description The most spans, and the most logs, to return. */
                limit?: number;
            };
            header?: never;
            path: {
                /** @description The trace ID as 32 hex digits */
                trace_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Trace"];
                };
            };
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
}
type ArrayOfAttributeValue = components["schemas"]["AttributeValue"][];
