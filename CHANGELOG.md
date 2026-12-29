# Changelog

All notable changes to otelo are in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased](https://github.com/sukovanej/otelo/compare/v0.0.12...main)

## [0.0.12](https://github.com/sukovanej/otelo/compare/v0.0.11...v0.0.12) - 2026-12-29

### Changed

- `otelo login` keeps the secret of a daemon in a file under `~/.config/otelo/secrets`, such as `https-otelo.example.com`. Only your user can read the file and list the directory. It used the keyring of the OS before, and the CLI no longer reads that. Run `otelo login` once more for each daemon, then delete the old entries of the service `otelo` from the macOS Keychain or the Secret Service.

### Removed

- On macOS, `otelo serve` no longer collects the CPU, the memory, the disks, and the network of the machine, or the CPU and the memory of its services and of otelo itself. Its telemetry has no `host.name` and no `host.id` there. It still reports its storage and its pipeline. Linux collects everything as before.

### Fixed

- After the daemon rebuilds its index, or was down for a while, metric charts over ranges longer than 6 hours could say "No series match" for up to a minute after the "Indexing the journal" bar went away. The daemon now summarizes the metrics as soon as it has indexed them, and the bar stays until that is done.

## [0.0.11](https://github.com/sukovanej/otelo/compare/v0.0.10...v0.0.11) - 2026-12-29

### Changed

- A metric chart over a long range, such as 7 days, loads faster. When the step is a whole number of hours, the daemon reads the summaries by the hour instead of those by the minute, and takes the minutes only for the hours that the range cuts or that have no summary yet. The answer adds up to the same numbers, give or take the last digit of an average. `--resolution 1h` follows the same rule, so it no longer misses the newest hour, and it starts at the minute the range starts and not at the hour before it.
- Each chart, table and list shows the answer to a new time range as soon as its own request finishes, and a line along the top of a chart's panel shows that it is loading. Before, everything on the page waited for the slowest request. The same holds for the reload when the browser tab gets the focus back. Going back to an earlier range keeps the current charts, dimmed, until the new answers land.
- The page of a service shows its sections as they load, with a skeleton in place of each chart of requests, CPU and memory. Before, all of them waited for the summary of the service. When the summary fails to load, the other sections stay.

### Fixed

- `otelo metrics` and the metrics page list a series that started in the newest hour also when the range is over 14 days. They used to leave it out until that hour had its summary.

## [0.0.10](https://github.com/sukovanej/otelo/compare/v0.0.9...v0.0.10) - 2026-12-23

### Added

- The logs and the traces have a sidebar of filters on their left. Ticking levels and services on the logs, or "Errors only" and services on the traces, builds the query, such as `level in (error, warn) AND service = "api"`, and a typed query ticks the boxes it names. Each box shows how many lines or spans it stands for under the rest of the query. The Filters button hides the sidebar. Below 768 px it starts hidden and opens over the list.
- Shift+Enter in the query field runs the query as it is, also while the suggestions are open.
- A button at the end of the query field clears the query and runs it.

### Changed

- The query field draws each finished expression as a box, such as `level in error, warn`, with `AND`, `OR` and `NOT` in small capitals between them. A click on a box opens it for editing with the clicked word selected, and its cross removes the expression and runs the rest. The arrow keys and Backspace open the box beside the caret. The query itself, in a link or a saved dashboard, is the same text as before.
- The query field no longer shows an example query while it is empty.
- The query field selects its first suggestion, and Enter takes the selected one. Enter runs the query when the suggestions are closed or the word is already written out.
- Completion suggests `and` and `or` only after a space, not right after a closing quote or parenthesis.
- A query needs an `AND` or an `OR` between two terms. `level = fatal service = api` used to mean `level = fatal AND service = api`, and is now an error that names the column of the second term. A saved dashboard, a script, or a link with such a query needs the `AND` added.
- `otelo serve` reads the secret of the API from `OTELO_SECRET`, and does not start without it. It used to check a password whose hash `otelo init` kept in the data directory. Set `OTELO_SECRET` to the old password, and the secrets that `otelo login` stored keep working.
- The CLI reads `OTELO_SECRET` instead of `OTELO_PASSWORD`. The body of `POST /api/login` holds `secret` instead of `password`, and the cookie is `otelo_secret`, so each browser has to log in once more.

### Removed

- `otelo init`. `openssl rand -hex 32` generates a secret, and `otelo serve` makes the data directory.
- Releases and canary builds no longer cover macOS on Intel. The installer and `otelo update` find no build there. macOS on Apple silicon keeps its build.

### Fixed

- The first and last bars of a chart stay inside it when the range starts or ends partway through a step. They used to run past the right edge or over the numbers on the left. A bar of a partial step is now as wide as the part in the range allows. The first and last points of a line move inside the chart the same way.

## [0.0.9](https://github.com/sukovanej/otelo/compare/v0.0.8...v0.0.9) - 2026-12-21

### Added

- The web UI works on a phone. Below 768 px wide:
  - Tables keep the columns that name a row and its main number, and drop the rest. The traces show their time, root span, and duration.
  - The sections sit in a bar at the bottom of the screen, each with its icon and name. The open section takes the accent color and a mark at the bar's top edge.
  - An open log line or span fills the screen, and Close brings the list back. Its fields stack their names above their values, and the = and ≠ filter buttons show without a hover. Back closes it too.
  - The spans of a trace draw their bars under their names, across the width of the span column.
  - Long text in a table row wraps to two lines.
  - The range picker hides its − and + buttons. The presets still change the length of the range.
  - The metrics page shows either the list of names or one metric, with a link back to the list.
  - A trace and the widget editor fill the screen.
  - A dashboard's header takes two rows: its name with the + and ⋯ buttons, then the range picker. The description field shows only on a wider screen.
  - The range picker fills its row, and shows the day of a past range above its times, without seconds.

### Changed

- On a touch screen, buttons, tabs, menu options, and table rows are at least 36 px tall, and the page no longer zooms in when a field takes the focus.
- Live is a toggle with a pulsing dot while it reloads, instead of a checkbox.
- The view tabs are a segmented control, and the section links in the header show the open section on a filled background.
- In dark mode the page is darker than the bars and panels on it. In light mode the warn, info, error, success, and accent colors are darker, so badge text passes WCAG AA contrast.
- A chart's legend sits to the left of the plot, as a column that scrolls when it is taller than the plot, instead of under it. In a narrow panel it stays under the plot, at most three rows tall.
- On a touch screen a panel's header stays as short as on a desktop. Its buttons keep their 36 px height and reach over the header's padding.
- A value widget two rows tall shows its number in the middle of the box, a little smaller, and without the sparkline.
- A dashboard no longer shows a Dashboards link above its name. The section link leads back to the list.
- Page titles are larger, dialogs and popovers fade in, and buttons and rows show a press.
- The dashboards list shows one New dashboard button while it is empty.
- A table's header keeps a top edge while rows scroll under it, so the panel no longer looks cut open at the top.
- The step buttons of the range picker (‹, ›, −, +, and Now) wait 500 ms after the last click before the page reads the new range, so a few quick clicks ask the daemon once. The label follows each click at once.

### Fixed

- The From and To fields of an open range picker follow a step of the range.
- A metric of many points no longer makes its chart subscribe to each point, which the dev build reported as `HUGE_FAN_IN` and `GRAPH_GROWTH`.

## [0.0.8](https://github.com/sukovanej/otelo/compare/v0.0.7...v0.0.8) - 2026-10-10

The storage version goes up to 5. `otelo serve` rebuilds `telemetry.sqlite` from the journal when it starts, so the update needs no `otelo reindex`.

### Added

- A bar under the header of the web UI fills while the index catches up with the journal, such as after a rebuild, and the open page reads again once it has. `GET /api/events` streams how far the index of each signal has read, as server-sent events. Only one browser tab reads the stream, and it passes the events to the other tabs, so open tabs don't use up the six connections a browser keeps to one host.

### Changed

- `otelo serve` starts on a `telemetry.sqlite` of another storage version. It deletes the file and builds it again from the journal while it receives, so an update that changes the storage needs no stop and no `otelo reindex`. Until the indexer catches up, queries miss the newest hours. The daemon logs `caught up with the journal` when it has.
- `telemetry.sqlite` stores the attributes of a log or a span by how often their values repeat. A value that repeats across a group of records is kept once for the group or once in a table of values, and only the rest stay on the row. On 242,270 spans the file went from 261 MB to 48.8 MB, and a filter on one attribute went from 180 to 430 ms down to 6 to 200 ms.
- The service pages read summaries of the spans by the minute and the hour, in place of every span of the range. A summary covers the spans of one service, name, kind, status, and the attributes that the OpenTelemetry semantic conventions group duration metrics by. A week of one app took 4.5 s of database queries on a 1-CPU server before.
- The indexer replaces the literals in `db.query.text` and `db.statement` of a SQL database with `?` and collapses lists. An app that writes its values into the query text now gets one query group per query, not one per call.
- A dashboard widget draws a skeleton of its chart while it loads, in place of "Loading…".

### Fixed

- On a phone, the query field of the logs and traces pages shrank to nothing, and the Run button went past the edge of the screen. The time range now goes on its own row below the query field and Run.
- While the indexer caught up with the journal, the metric rollups ran ahead of it. They marked minutes and hours as done before their points were indexed, and a chart over more than a few hours showed nothing for them. A rebuild of the storage lost the rollups of nearly every day it rebuilt. The rollups now stop at the last frame the indexer has read, and the rebuild of this update brings back the rollups it lost.
- A thread of the daemon that panicked, such as the indexer, printed to stderr only, and nothing in otelo's own logs showed it. The panic is now an error log with its message, thread, file, line, and backtrace.
- Leaving a page while it still loaded, such as a click on a nav link right after "Earlier", broke the router until a reload. The URL stopped changing and "Loading…" stayed. A patch of Solid's scheduler fixes it until Solid ships its own fix.
- Switching a widget from Value to Time series, or a query from Metrics to Spans, stopped the whole web UI, Cancel included.
- During a slow load, the range label showed the old and the new range at once, Group by still offered a name just picked, "Edit the widget" waited for the reload to finish, and "Add a query" kept the editor on the old query.
- The services view lost the language of a service after `otelo reindex`. A service took the resource of its host metrics, which has no `telemetry.sdk.language`. It now takes the resource of its newest log or span.

## [0.0.7](https://github.com/sukovanej/otelo/compare/v0.0.6...v0.0.7) - 2026-10-08

### Changed

- An arrow key in the query suggestions or the calendar, and a drag of a Select tag or a dashboard widget, re-run a tenth of the code they did. An arrow key in the calendar went from 43 re-runs to 4.
- The chart legend keeps its focus when the chart reloads.

### Fixed

- "Loading…" stayed on the logs and traces pages after a sort, a new query, or a reload.
- Removing a query tab to the right of the shown one showed the wrong tab.
- The sort header of the traces page lagged a click while the sorted list loaded, and a second click sorted from the old order.
- A second filter click during a load dropped the first term.
- An open suggestion list jumped back to the left on every keystroke.
- A menu removed while open kept its window listeners.
- Log out showed nothing while it ran and hid a failure. The button reads "Logging out…" and an alert shows the error.
- A dashboard widget whose query changed kept its old message with no sign of the load. The message dims while the widget loads.

## [0.0.6](https://github.com/sukovanej/otelo/compare/v0.0.5...v0.0.6) - 2026-10-08

The storage version goes up to 2. After the update, stop the daemon and run `otelo reindex` before `otelo serve` starts again.

### Changed

- A query of one service reads only the rows of that service, through a new index on the service of a resource. It read every span or log line of the time range and checked the service of each. On 217k spans, counting the spans of a small service went from 36 ms to 1 ms.
- The query suggestions open only where an expression can start: in an empty input, or after a space, `(`, or `,`. They opened on every keystroke, click, and caret move. Taking a suggestion inserts its text and closes the list, and Arrow Down still opens it at the caret.
- `/api/openapi.json` is OpenAPI 3.2. Tools that read only 3.1 may refuse it.
- An otter is the logo and the favicon.

### Fixed

- A dashboard widget that changed from an unnamed metric to a named one kept "Pick a metric to see its numbers." while its title changed.
- A dashboard page copied its fetched definition a flush late, and Solid warned about it. A refetch now keeps a draft with edits and replaces one without.

## [0.0.5](https://github.com/sukovanej/otelo/compare/v0.0.4...v0.0.5) - 2026-10-06

### Added

- The `otelo` agent skill tells a coding agent how to investigate an app with the CLI: which command to run first, how to narrow a query, and how to go from a log line to its trace. `npx skills add sukovanej/otelo` installs it.
- `/api/spans`, `/api/traces`, and `/api/logs` return `next`, and take it back as `after` for the page after it. A page reads only its own rows. `otelo spans`, `otelo traces`, and `otelo logs --raw` follow `next` until they have `--limit` rows.
- A "wait for a blocking thread" span covers the time an API request waits for one of the two threads that run queries. It showed as a gap before `open reader`.
- `/api/complete` and `otelo complete` take `since`, `until`, and `context`.

### Changed

- Completion suggests only the fields and values that the rest of the query can match in the time range. `service = "caddy" and http.route = ` lists the routes of caddy, and a widget's filter lists the attributes of its metric. Operators follow the type of the attribute, and an `in` list leaves out the values it already has.
- The `limit` of `/api/spans`, `/api/traces`, and `/api/logs` goes up to 1000. The UI loads 200 more spans or log lines, or 50 more traces, as the end of a list scrolls into reach, where it read the whole list again with twice the limit.

### Fixed

- Reading four days of spans in pages of 10,000 grew the daemon's heap from 46 to 155 MB in four minutes. Pages of at most 1000 rows keep it down.
- A chart's tooltip draws above the page and stays inside the window. A long series label in a widget's right half cut off its start.

## [0.0.4](https://github.com/sukovanej/otelo/compare/v0.0.3...v0.0.4) - 2026-10-04

### Added

- `--daemon` takes the name of a remote as well as an address. `otelo remote add prod https://otelo.example.com` keeps the name in `~/.config/otelo/remote.json`, and `otelo logs --daemon prod` reads that daemon. A value with / or : is an address, and anything else is a name.
- `otelo login` keeps the password of a daemon in the keyring of the OS, the macOS Keychain or the Secret Service on Linux, and `otelo logout` deletes it. Where the keyring is unavailable or has no password for the address, the CLI sends `OTELO_PASSWORD`. A 401 says which of the two to fix.

### Fixed

- A filter of alternatives, `service in (a, b, c)` or `service = a OR service = b`, kept only its first alternative inside the time range and the metric. The others matched records of any time and any metric, so a metric grouped by service also drew the other metrics of those services.
- A widget's action buttons no longer cut its title short. They take no width until the widget is hovered or holds focus, and on a touch screen they always show.

## [0.0.3](https://github.com/sukovanej/otelo/compare/v0.0.2...v0.0.3) - 2026-10-04

### Added

- Dashboards. A dashboard is a grid of 12 columns of widgets: time series, values, top lists, and notes. Widgets move and resize on the grid, and changes stay in the browser until Save. `state.sqlite` keeps the dashboards, and `/api/dashboards` and `otelo dashboard` list, show, create, replace, and delete them.
- `/api/spans/groups` takes `rank` and `order`, and `/api/metrics/{name}` takes `order`. `/api/logs/counts` is new and takes `order` too. A top list of the lowest P95 of routes shows the fastest routes.
- In the fields of a log line or a span, the service opens its page, trace_id opens the trace, and span_id and parent_span_id open the trace with that span selected.
- A list loads its next page when its end scrolls within 600px of the bottom of the page. The Show more button is gone.

### Fixed

- A chart redraws only what changed. Three series with gaps subscribed one effect to 45 sources, and a reload with the same data redrew every path.

## [0.0.2](https://github.com/sukovanej/otelo/compare/v0.0.1...v0.0.2) - 2026-10-04

### Added

- `otelo spans --sort` and `otelo traces --sort` list the `newest`, `oldest`, `longest`, or `shortest` first, and `/api/spans` and `/api/traces` take the same `sort`. A click on Time or Duration on the traces page sorts by it.
- The range picker has − and + beside its label. + takes Last hour to 2h, 3h, and so on, and − goes back, down to 5 minutes.

### Fixed

- The daemon runs at most two API queries at once. On Linux, glibc kept a memory arena for each of the eight queries a UI page sends, and otelo grew from 16 MB to 86 MB in an hour and a half of use.
- After a zoom on a chart, the selection no longer follows the pointer.

## [0.0.1](https://github.com/sukovanej/otelo/releases/tag/v0.0.1) - 2026-10-03

The first release.

### Added

- `otelo serve` receives OTLP logs, traces, and metrics on port 4317 (gRPC) and 4318 (HTTP). It writes each request to a journal before it answers, and indexes the journal into SQLite.
- Every 15 seconds the daemon records the CPU, load, memory, disks, and network of its host, and the CPU and memory of each systemd or launchd service.
- The daemon sends its own logs and traces to itself, under the service `otelo`.
- The daemon serves a web UI on the address of its API. It shows logs, traces and spans, metrics, and each service with its HTTP routes, database queries, and outgoing calls.
- One query language covers logs, spans, and metrics. The UI and `otelo complete` suggest what fits at the cursor, and `otelo index` adds an index on an attribute.
- The CLI reads the same API: `logs`, `spans`, `traces`, `trace`, `metrics`, `metric`, `services`, `service`, and `attributes`. It prints a table to a terminal and JSON otherwise.
- `otelo init` makes the password that the API asks for, as a cookie or a bearer token. `otelo serve --unsafe-no-auth` skips it and listens on loopback only.
- `otelo reindex` builds `telemetry.sqlite` again from the journal.
- `otelo update` installs the newest release, and `otelo update --canary` the newest build of `main`.
