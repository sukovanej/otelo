#![cfg(unix)]

mod common;

use std::process::{Command, Output, Stdio};

use common::{
    Daemon, StopSignal, find_header_value, send_request, send_request_with_body, start_daemon,
    start_daemon_without_auth, stop_daemon,
};

fn send_login(daemon: &Daemon, secret: &str, headers: &[(&str, &str)]) -> String {
    let mut headers = headers.to_vec();
    headers.push(("Content-Type", "application/json"));
    send_request_with_body(
        &daemon.api_addr,
        "POST",
        "/api/login",
        &headers,
        &format!(r#"{{"secret":"{secret}"}}"#),
    )
}

fn get_services_with_cookie(daemon: &Daemon, secret: &str) -> String {
    send_request(
        &daemon.api_addr,
        "GET",
        "/api/services",
        &[("Cookie", &format!("theme=dark; otelo_secret={secret}"))],
    )
}

fn get_services_with_bearer(daemon: &Daemon, secret: &str) -> String {
    send_request(
        &daemon.api_addr,
        "GET",
        "/api/services",
        &[("Authorization", &format!("Bearer {secret}"))],
    )
}

fn try_to_serve_with_secret(secret: Option<&str>) -> Output {
    let dir = tempfile::tempdir().unwrap();
    let mut command = Command::new(env!("CARGO_BIN_EXE_otelo"));
    command.env_remove("OTELO_SECRET");
    if let Some(secret) = secret {
        command.env("OTELO_SECRET", secret);
    }
    command
        .args(["serve", "--listen", "127.0.0.1:0"])
        .args(["--otlp-http", "127.0.0.1:0"])
        .args(["--otlp-grpc", "127.0.0.1:0"])
        .args(["--own-telemetry", "off", "--data"])
        .arg(dir.path())
        .stdin(Stdio::null())
        .output()
        .unwrap()
}

#[test]
fn serve_without_a_secret_does_not_start() {
    for secret in [None, Some(""), Some(" ")] {
        let output = try_to_serve_with_secret(secret);
        assert!(!output.status.success());
        let stderr = String::from_utf8(output.stderr).unwrap();
        assert!(stderr.contains("set OTELO_SECRET"), "{stderr}");
    }
}

#[test]
fn serve_with_a_secret_that_no_cookie_can_hold_does_not_start() {
    for secret in ["two words", "semi;colon", "háček"] {
        let output = try_to_serve_with_secret(Some(secret));
        assert!(!output.status.success());
        let stderr = String::from_utf8(output.stderr).unwrap();
        assert!(stderr.contains("cookie"), "{stderr}");
        assert!(!stderr.contains(secret), "{stderr}");
    }
}

#[test]
fn unsafe_no_auth_serves_the_api_without_a_secret() {
    let dir = tempfile::tempdir().unwrap();
    let daemon = start_daemon_without_auth(dir.path());
    let response = send_request(&daemon.api_addr, "GET", "/api/services", &[]);
    assert!(response.starts_with("HTTP/1.1 200"), "{response}");
    let output = daemon
        .otelo_command()
        .env_remove("OTELO_SECRET")
        .args(["services", "--json"])
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    stop_daemon(daemon, StopSignal::Term);
}

#[test]
fn unsafe_no_auth_does_not_listen_beyond_loopback() {
    let dir = tempfile::tempdir().unwrap();
    let output = Command::new(env!("CARGO_BIN_EXE_otelo"))
        .args([
            "serve",
            "--unsafe-no-auth",
            "--listen",
            "0.0.0.0:0",
            "--data",
        ])
        .arg(dir.path())
        .stdin(Stdio::null())
        .output()
        .unwrap();
    assert!(!output.status.success());
    let stderr = String::from_utf8(output.stderr).unwrap();
    assert!(stderr.contains("loopback"), "{stderr}");
}

#[test]
fn the_api_needs_the_secret_and_the_ui_does_not() {
    let dir = tempfile::tempdir().unwrap();
    let daemon = start_daemon(dir.path());
    for path in ["/api/services", "/api/openapi.json", "/api/nothing"] {
        let response = send_request(&daemon.api_addr, "GET", path, &[]);
        assert!(response.starts_with("HTTP/1.1 401"), "{path}: {response}");
    }
    let response = get_services_with_bearer(&daemon, "WRONGSECRET");
    assert!(response.starts_with("HTTP/1.1 401"), "{response}");
    let response = get_services_with_cookie(&daemon, "WRONGSECRET");
    assert!(response.starts_with("HTTP/1.1 401"), "{response}");
    let response = get_services_with_bearer(&daemon, &daemon.secret);
    assert!(response.starts_with("HTTP/1.1 200"), "{response}");
    let response = get_services_with_cookie(&daemon, &daemon.secret);
    assert!(response.starts_with("HTTP/1.1 200"), "{response}");
    for path in ["/health", "/", "/logs"] {
        let response = send_request(&daemon.api_addr, "GET", path, &[]);
        assert!(!response.starts_with("HTTP/1.1 401"), "{path}: {response}");
    }
    stop_daemon(daemon, StopSignal::Term);
}

#[test]
fn the_login_sets_the_secret_as_a_cookie_and_the_logout_clears_it() {
    let dir = tempfile::tempdir().unwrap();
    let daemon = start_daemon(dir.path());
    let wrong = send_login(&daemon, "WRONGSECRET", &[]);
    assert!(wrong.starts_with("HTTP/1.1 401"), "{wrong}");
    assert!(find_header_value(&wrong, "set-cookie").is_none());

    let right = send_login(&daemon, &daemon.secret, &[]);
    assert!(right.starts_with("HTTP/1.1 204"), "{right}");
    let cookie = find_header_value(&right, "set-cookie").unwrap();
    assert!(
        cookie.starts_with(&format!("otelo_secret={};", daemon.secret)),
        "{cookie}"
    );
    for attribute in ["HttpOnly", "SameSite=Strict", "Path=/"] {
        assert!(cookie.contains(attribute), "{cookie}");
    }
    assert!(!cookie.contains("Secure"), "{cookie}");
    let behind_a_proxy = send_login(&daemon, &daemon.secret, &[("Host", "otelo.example.com")]);
    let cookie = find_header_value(&behind_a_proxy, "set-cookie").unwrap();
    assert!(cookie.contains("; Secure"), "{cookie}");

    let logout = send_request(&daemon.api_addr, "POST", "/api/logout", &[]);
    assert!(logout.starts_with("HTTP/1.1 204"), "{logout}");
    let cookie = find_header_value(&logout, "set-cookie").unwrap();
    assert!(cookie.starts_with("otelo_secret=;"), "{cookie}");
    assert!(cookie.contains("Max-Age=0"), "{cookie}");
    stop_daemon(daemon, StopSignal::Term);
}

#[test]
fn the_cli_sends_otelo_secret() {
    let dir = tempfile::tempdir().unwrap();
    let daemon = start_daemon(dir.path());
    let without_secret = daemon
        .otelo_command()
        .env_remove("OTELO_SECRET")
        .args(["services", "--json"])
        .output()
        .unwrap();
    assert!(!without_secret.status.success());
    let stderr = String::from_utf8(without_secret.stderr).unwrap();
    assert!(stderr.contains("set OTELO_SECRET"), "{stderr}");
    let with_secret = daemon
        .otelo_command()
        .args(["services", "--json"])
        .output()
        .unwrap();
    assert!(
        with_secret.status.success(),
        "{}",
        String::from_utf8_lossy(&with_secret.stderr)
    );
    stop_daemon(daemon, StopSignal::Term);
}

#[test]
fn the_cli_sends_the_stored_secret_before_otelo_secret() {
    let dir = tempfile::tempdir().unwrap();
    let config_dir = tempfile::tempdir().unwrap();
    let daemon = start_daemon(dir.path());
    let secrets_dir = config_dir.path().join("otelo/secrets");
    std::fs::create_dir_all(&secrets_dir).unwrap();
    std::fs::write(
        secrets_dir.join(format!("http-{}", daemon.api_addr.replace(':', "%3A"))),
        &daemon.secret,
    )
    .unwrap();
    let output = daemon
        .otelo_command()
        .env("XDG_CONFIG_HOME", config_dir.path())
        .env("OTELO_SECRET", "WRONGSECRET")
        .args(["services", "--json"])
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    stop_daemon(daemon, StopSignal::Term);
}

#[test]
fn the_cli_sends_otelo_secret_without_a_home() {
    let dir = tempfile::tempdir().unwrap();
    let daemon = start_daemon(dir.path());
    let output = daemon
        .otelo_command()
        .env_remove("XDG_CONFIG_HOME")
        .env_remove("HOME")
        .args(["services", "--json"])
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    stop_daemon(daemon, StopSignal::Term);
}
