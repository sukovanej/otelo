use std::io::{self, IsTerminal};

use anyhow::{Context, bail, ensure};

use super::client::DaemonArgs;
use super::secret_file::{delete_stored_secret, find_secret_file, write_secret_file};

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

pub fn store_daemon_secret(args: &LoginArgs) -> anyhow::Result<()> {
    let address = args.daemon.resolve_address()?;
    let secret_file = find_secret_file(&address)?;
    let secret = read_secret(&format!("Secret of {address}: "))?;
    write_secret_file(&secret_file, &secret)?;
    eprintln!("The secret of {address} is in {}.", secret_file.display());
    Ok(())
}

pub fn delete_daemon_secret(args: &LogoutArgs) -> anyhow::Result<()> {
    let address = args.daemon.resolve_address()?;
    ensure!(
        delete_stored_secret(&address)?,
        "no secret of {address} is stored"
    );
    Ok(())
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
