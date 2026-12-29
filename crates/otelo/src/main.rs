use clap::{Parser, Subcommand};
use otelo::{cli, reindex, serve, update};

#[derive(Parser)]
#[command(version, about = "Deploy, run, and observe the apps on one server")]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Run the daemon, whose API needs the secret in `OTELO_SECRET`
    Serve(serve::ServeArgs),
    /// Build telemetry.sqlite again from the journal, with the daemon stopped
    Reindex(reindex::ReindexArgs),
    /// Print log lines, grouped by message template unless --raw
    Logs(cli::LogsArgs),
    /// List spans, newest first, or their groups with --by
    Spans(cli::SpansArgs),
    /// List traces by their root span, newest first
    Traces(cli::TracesArgs),
    /// Print the span tree and the logs of one trace
    Trace(cli::TraceArgs),
    /// List the metric series
    Metrics(cli::MetricsArgs),
    /// Print the series of one metric in buckets
    Metric(cli::MetricArgs),
    /// List the services with their requests, errors, latency, and logs
    Services(cli::ServicesArgs),
    /// Print the requests, errors, latency, and logs of one service, with its HTTP routes and
    /// database queries
    Service(cli::ServiceArgs),
    /// List the attributes a query can read, with their types
    Attributes(cli::AttributesArgs),
    /// Suggest what can go at the cursor of a query
    Complete(cli::CompleteArgs),
    /// List, add, or remove the indexed attributes
    Index(cli::IndexArgs),
    /// List, print, save, or delete the dashboards of the web UI
    Dashboard(cli::DashboardArgs),
    /// List, add, or remove the otelo daemons on other machines that --daemon can name
    Remote(cli::RemoteArgs),
    /// Store the secret of a daemon in ~/.config/otelo/secrets, read from the terminal or stdin
    Login(cli::LoginArgs),
    /// Delete the secret of a daemon from ~/.config/otelo/secrets
    Logout(cli::LogoutArgs),
    /// Print the spec of the query API that /api/openapi.json serves, without a daemon
    Openapi,
    /// Replace this executable with the newest release, or with the newest build of main
    Update(update::UpdateArgs),
}

fn main() -> anyhow::Result<()> {
    match Cli::parse().command {
        Command::Serve(args) => serve::run_daemon(args),
        Command::Reindex(args) => reindex::reindex_telemetry(&args),
        Command::Logs(args) => cli::print_logs(&args),
        Command::Spans(args) => cli::print_spans(&args),
        Command::Traces(args) => cli::print_traces(&args),
        Command::Trace(args) => cli::print_trace(&args),
        Command::Metrics(args) => cli::print_metrics(&args),
        Command::Metric(args) => cli::print_metric_series(&args),
        Command::Services(args) => cli::print_services(&args),
        Command::Service(args) => cli::print_service(&args),
        Command::Attributes(args) => cli::print_attributes(&args),
        Command::Complete(args) => cli::print_completions(&args),
        Command::Index(args) => cli::change_and_print_indexes(&args),
        Command::Dashboard(args) => cli::change_and_print_dashboards(&args),
        Command::Remote(args) => cli::change_and_print_remotes(&args),
        Command::Login(args) => cli::store_daemon_secret(&args),
        Command::Logout(args) => cli::delete_daemon_secret(&args),
        Command::Openapi => {
            println!("{}", otelo_api::build_openapi_spec().to_pretty_json()?);
            Ok(())
        }
        Command::Update(args) => update::update_executable(&args),
    }
}
