use std::fs;
use std::io::{self, Write};
use std::path::{Path, PathBuf};

use anyhow::Context;
use tempfile::NamedTempFile;

use super::client::escape_path_segment;
use super::config_directory::{find_config_directory, require_config_directory};
use super::remote::DaemonAddress;

pub fn read_stored_secret(address: &DaemonAddress) -> anyhow::Result<Option<String>> {
    // A service or a CI job can run without HOME, and still has OTELO_SECRET.
    let Some(config_directory) = find_config_directory() else {
        return Ok(None);
    };
    let secret_file = build_secret_file_path(&config_directory, address);
    match fs::read_to_string(&secret_file) {
        Ok(secret) => Ok(Some(secret.trim().to_owned()).filter(|secret| !secret.is_empty())),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(None),
        Err(error) => Err(error).with_context(|| format!("read {}", secret_file.display())),
    }
}

pub fn write_stored_secret(address: &DaemonAddress, secret: &str) -> anyhow::Result<PathBuf> {
    let secret_file = build_secret_file_path(&require_config_directory()?, address);
    write_file_only_the_user_can_read(&secret_file, secret)
        .with_context(|| format!("write {}", secret_file.display()))?;
    Ok(secret_file)
}

pub fn delete_stored_secret(address: &DaemonAddress) -> anyhow::Result<bool> {
    let secret_file = build_secret_file_path(&require_config_directory()?, address);
    match fs::remove_file(&secret_file) {
        Ok(()) => Ok(true),
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(false),
        Err(error) => Err(error).with_context(|| format!("delete {}", secret_file.display())),
    }
}

// The scheme is part of the name, so the secret of an https:// address never goes out over http://.
fn build_secret_file_path(config_directory: &Path, address: &DaemonAddress) -> PathBuf {
    let address = address.to_string();
    let file_name = address.split_once("://").map_or_else(
        || escape_path_segment(&address),
        |(scheme, host)| format!("{scheme}-{}", escape_path_segment(host)),
    );
    config_directory.join("secrets").join(file_name)
}

// A temporary file has the mode 0600 from the start, also when it replaces a file with a wider one.
fn write_file_only_the_user_can_read(path: &Path, contents: &str) -> io::Result<()> {
    let directory = path.parent().unwrap_or_else(|| Path::new("."));
    fs::create_dir_all(directory)?;
    let mut temporary_file = NamedTempFile::new_in(directory)?;
    writeln!(temporary_file, "{contents}")?;
    temporary_file.persist(path)?;
    Ok(())
}
