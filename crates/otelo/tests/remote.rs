use std::io::Write;
use std::path::Path;
use std::process::{Command, Output, Stdio};

fn run_otelo(config_dir: &Path, args: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_otelo"))
        .args(args)
        .env("XDG_CONFIG_HOME", config_dir)
        .env_remove("OTELO_URL")
        .output()
        .unwrap()
}

fn read_stderr(output: &Output) -> String {
    String::from_utf8(output.stderr.clone()).unwrap()
}

#[test]
fn add_writes_the_address_of_a_remote_to_remote_json() {
    let config_dir = tempfile::tempdir().unwrap();
    let output = run_otelo(
        config_dir.path(),
        &["remote", "add", "mudro", "https://otelo.mudro.cz/"],
    );
    assert!(output.status.success(), "{}", read_stderr(&output));

    let remotes_json =
        std::fs::read_to_string(config_dir.path().join("otelo/remote.json")).unwrap();
    let remotes: serde_json::Value = serde_json::from_str(&remotes_json).unwrap();
    assert_eq!(
        remotes,
        serde_json::json!({"mudro": {"address": "https://otelo.mudro.cz"}})
    );

    let output = run_otelo(config_dir.path(), &["remote", "list", "--json"]);
    assert!(output.status.success(), "{}", read_stderr(&output));
    let listed: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(listed, remotes);
}

#[test]
fn add_keeps_a_remote_of_the_same_name() {
    let config_dir = tempfile::tempdir().unwrap();
    run_otelo(
        config_dir.path(),
        &["remote", "add", "mudro", "https://a.example"],
    );
    let output = run_otelo(
        config_dir.path(),
        &["remote", "add", "mudro", "https://b.example"],
    );
    assert!(!output.status.success());
    assert!(read_stderr(&output).contains("otelo remote remove mudro"));
    let output = run_otelo(config_dir.path(), &["remote", "list", "--json"]);
    let listed: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(listed["mudro"]["address"], "https://a.example");
}

#[test]
fn add_refuses_an_address_without_http() {
    let config_dir = tempfile::tempdir().unwrap();
    let output = run_otelo(
        config_dir.path(),
        &["remote", "add", "mudro", "otelo.mudro.cz"],
    );
    assert!(!output.status.success());
    assert!(read_stderr(&output).contains("http://"));
    assert!(!config_dir.path().join("otelo/remote.json").exists());
}

#[test]
fn list_without_remote_json_prints_no_remotes() {
    let config_dir = tempfile::tempdir().unwrap();
    let output = run_otelo(config_dir.path(), &["remote", "list", "--json"]);
    assert!(output.status.success(), "{}", read_stderr(&output));
    let listed: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(listed, serde_json::json!({}));
}

#[test]
fn add_refuses_a_name_that_daemon_reads_as_an_address() {
    let config_dir = tempfile::tempdir().unwrap();
    let output = run_otelo(
        config_dir.path(),
        &[
            "remote",
            "add",
            "otelo.mudro.cz:443",
            "https://otelo.mudro.cz",
        ],
    );
    assert!(!output.status.success());
    assert!(read_stderr(&output).contains("as an address"));
}

#[test]
fn daemon_of_a_name_queries_the_remote_of_that_name() {
    let config_dir = tempfile::tempdir().unwrap();
    let output = run_otelo(config_dir.path(), &["services", "--daemon", "mudro"]);
    assert!(!output.status.success());
    assert!(
        read_stderr(&output).contains("otelo remote add mudro"),
        "{}",
        read_stderr(&output)
    );

    let output = Command::new(env!("CARGO_BIN_EXE_otelo"))
        .args(["services"])
        .env("XDG_CONFIG_HOME", config_dir.path())
        .env("OTELO_URL", "mudro")
        .output()
        .unwrap();
    assert!(read_stderr(&output).contains("no remote is named mudro"));
}

#[test]
fn daemon_of_an_address_without_http_is_refused() {
    let config_dir = tempfile::tempdir().unwrap();
    let output = run_otelo(
        config_dir.path(),
        &["services", "--daemon", "127.0.0.1:7070"],
    );
    assert!(!output.status.success());
    assert!(read_stderr(&output).contains("http://"));
}

fn run_otelo_with_stdin(config_dir: &Path, args: &[&str], stdin: &str) -> Output {
    let mut child = Command::new(env!("CARGO_BIN_EXE_otelo"))
        .args(args)
        .env("XDG_CONFIG_HOME", config_dir)
        .env_remove("OTELO_URL")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    child
        .stdin
        .take()
        .unwrap()
        .write_all(stdin.as_bytes())
        .unwrap();
    child.wait_with_output().unwrap()
}

#[test]
fn login_keeps_a_secret_per_address_and_logout_deletes_it() {
    let config_dir = tempfile::tempdir().unwrap();
    let secrets_dir = config_dir.path().join("otelo/secrets");
    for (address, secret) in [
        ("https://otelo.mudro.cz", "first"),
        ("https://otelo.mudro.cz", "second"),
        ("http://127.0.0.1:7070", "local"),
    ] {
        let output = run_otelo_with_stdin(
            config_dir.path(),
            &["login", "--daemon", address],
            &format!("{secret}\n"),
        );
        assert!(output.status.success(), "{}", read_stderr(&output));
    }
    let read_secret_file = |name: &str| std::fs::read_to_string(secrets_dir.join(name)).unwrap();
    assert_eq!(read_secret_file("https-otelo.mudro.cz"), "second\n");
    assert_eq!(read_secret_file("http-127.0.0.1%3A7070"), "local\n");
    assert_eq!(std::fs::read_dir(&secrets_dir).unwrap().count(), 2);

    let logout = ["logout", "--daemon", "https://otelo.mudro.cz"];
    let output = run_otelo(config_dir.path(), &logout);
    assert!(output.status.success(), "{}", read_stderr(&output));
    assert!(!secrets_dir.join("https-otelo.mudro.cz").exists());
    let output = run_otelo(config_dir.path(), &logout);
    assert!(!output.status.success());
    assert!(read_stderr(&output).contains("no secret of https://otelo.mudro.cz"));
}

#[cfg(unix)]
#[test]
fn login_makes_the_secret_readable_only_by_its_user() {
    use std::os::unix::fs::PermissionsExt;

    let config_dir = tempfile::tempdir().unwrap();
    let secrets_dir = config_dir.path().join("otelo/secrets");
    let secret_file = secrets_dir.join("https-otelo.mudro.cz");
    std::fs::create_dir_all(&secrets_dir).unwrap();
    std::fs::write(&secret_file, "old").unwrap();
    std::fs::set_permissions(&secret_file, std::fs::Permissions::from_mode(0o644)).unwrap();
    let output = run_otelo_with_stdin(
        config_dir.path(),
        &["login", "--daemon", "https://otelo.mudro.cz"],
        "new\n",
    );
    assert!(output.status.success(), "{}", read_stderr(&output));
    assert_eq!(std::fs::read_to_string(&secret_file).unwrap(), "new\n");
    let mode = std::fs::metadata(&secret_file)
        .unwrap()
        .permissions()
        .mode();
    assert_eq!(mode & 0o777, 0o600);
}

#[cfg(unix)]
#[test]
fn login_makes_the_directory_of_the_secrets_listable_only_by_its_user() {
    use std::os::unix::fs::PermissionsExt;

    let config_dir = tempfile::tempdir().unwrap();
    let output = run_otelo_with_stdin(
        config_dir.path(),
        &["login", "--daemon", "https://otelo.mudro.cz"],
        "secret\n",
    );
    assert!(output.status.success(), "{}", read_stderr(&output));
    let secrets_dir = config_dir.path().join("otelo/secrets");
    let mode = std::fs::metadata(secrets_dir).unwrap().permissions().mode();
    assert_eq!(mode & 0o777, 0o700);
}

#[test]
fn login_without_a_config_directory_fails_before_it_reads_the_secret() {
    let output = Command::new(env!("CARGO_BIN_EXE_otelo"))
        .args(["login", "--daemon", "https://otelo.mudro.cz"])
        .env_remove("XDG_CONFIG_HOME")
        .env_remove("HOME")
        .stdin(Stdio::null())
        .output()
        .unwrap();
    assert!(!output.status.success());
    let stderr = read_stderr(&output);
    assert!(
        stderr.contains("neither XDG_CONFIG_HOME nor HOME"),
        "{stderr}"
    );
}

#[test]
fn removing_the_last_remote_of_an_address_deletes_its_secret() {
    let config_dir = tempfile::tempdir().unwrap();
    let secret_file = config_dir.path().join("otelo/secrets/https-a.example");
    for name in ["one", "two"] {
        run_otelo(
            config_dir.path(),
            &["remote", "add", name, "https://a.example"],
        );
    }
    run_otelo_with_stdin(config_dir.path(), &["login", "--daemon", "one"], "secret\n");
    run_otelo(config_dir.path(), &["remote", "remove", "one"]);
    assert!(secret_file.exists());
    let output = run_otelo(config_dir.path(), &["remote", "remove", "two"]);
    assert!(output.status.success(), "{}", read_stderr(&output));
    assert!(!secret_file.exists());
}
