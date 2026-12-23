use std::io::{self, IsTerminal};

use anyhow::{Context, bail};

use super::client::DaemonArgs;
use super::remote::DaemonAddress;
use crate::secret::SECRET_VARIABLE;

const KEYRING_SERVICE: &str = "otelo";

#[derive(clap::Args)]
pub struct LoginArgs {
    #[command(flatten)]
    daemon: DaemonArgs,
}

#[derive(clap::Args)]
pub struct LogoutArgs {
    #[command(flatten)]
    daemon: DaemonArgs,
}

pub enum StoredSecret {
    Found(String),
    Missing,
    KeyringUnavailable(keyring::Error),
}

pub fn store_daemon_secret(args: &LoginArgs) -> anyhow::Result<()> {
    let address = args.daemon.resolve_address()?;
    let entry = open_keyring_entry(&address)?;
    let secret = read_secret(&format!("Secret of {address}: "))?;
    entry
        .set_password(&secret)
        .map_err(|error| describe_unavailable_keyring(&error))
}

pub fn delete_daemon_secret(args: &LogoutArgs) -> anyhow::Result<()> {
    let address = args.daemon.resolve_address()?;
    match read_stored_secret(&address) {
        StoredSecret::Found(_) => delete_stored_secret(&address),
        StoredSecret::Missing => bail!("the keyring has no secret of {address}"),
        StoredSecret::KeyringUnavailable(error) => Err(describe_unavailable_keyring(&error)),
    }
}

#[must_use]
pub fn read_stored_secret(address: &DaemonAddress) -> StoredSecret {
    let secret = keyring::Entry::new(KEYRING_SERVICE, &address.to_string())
        .and_then(|entry| entry.get_password());
    match secret {
        Ok(secret) => StoredSecret::Found(secret),
        Err(keyring::Error::NoEntry) => StoredSecret::Missing,
        Err(error) => StoredSecret::KeyringUnavailable(error),
    }
}

pub fn delete_stored_secret(address: &DaemonAddress) -> anyhow::Result<()> {
    open_keyring_entry(address)?
        .delete_credential()
        .map_err(|error| describe_unavailable_keyring(&error))
}

fn open_keyring_entry(address: &DaemonAddress) -> anyhow::Result<keyring::Entry> {
    keyring::Entry::new(KEYRING_SERVICE, &address.to_string())
        .map_err(|error| describe_unavailable_keyring(&error))
}

fn describe_unavailable_keyring(error: &keyring::Error) -> anyhow::Error {
    anyhow::anyhow!("the keyring is unavailable ({error}); set {SECRET_VARIABLE} instead")
}

fn read_secret(prompt: &str) -> anyhow::Result<String> {
    let secret = if io::stdin().is_terminal() {
        rpassword::prompt_password(prompt).context("read the secret from the terminal")?
    } else {
        let mut line = String::new();
        io::stdin()
            .read_line(&mut line)
            .context("read the secret from stdin")?;
        line
    };
    let secret = secret.trim();
    if secret.is_empty() {
        bail!("the secret is empty");
    }
    Ok(secret.to_owned())
}
