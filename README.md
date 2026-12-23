# otelo

otelo receives the OpenTelemetry logs, traces, and metrics of the apps on one server, stores them on that server, and shows them in a web UI and a CLI. It is one binary, and it covers one server.

## Install

```sh
curl --proto '=https' --tlsv1.2 -LsSf https://github.com/sukovanej/otelo/releases/latest/download/otelo-installer.sh | sh
```

The installer puts `otelo` in `~/.local/bin`. Releases cover Linux on aarch64 and x86_64, and macOS on Apple silicon. The server runs on Linux. The macOS build is for the CLI on your own machine.

## Run

`otelo serve` runs the daemon. It reads one secret from `OTELO_SECRET`, and the web UI and the CLI need that secret to read the telemetry. Generate it once and keep it where the service manager can pass it to the daemon, such as an `EnvironmentFile` of a systemd unit:

```sh
echo "OTELO_SECRET=$(openssl rand -hex 32)"
```

The CLI sends the secret of a daemon from the keyring of the OS, where `otelo login` puts it, or else from `OTELO_SECRET`.

## Update

```sh
otelo update            # the newest release
otelo update --canary   # the newest build of main
```

A running daemon keeps the old version until it restarts. [CHANGELOG.md](CHANGELOG.md) lists the changes of each release.

## Agent skill

The `otelo` skill teaches a coding agent to investigate an app from its telemetry with the CLI. [skills](https://github.com/vercel-labs/skills) installs it into the agents of a project, or of the user with `-g`:

```sh
npx skills add sukovanej/otelo
```

## License

[MIT](LICENSE)
