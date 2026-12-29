use std::path::{Path, PathBuf};

use anyhow::Context;

pub fn find_config_directory() -> Option<PathBuf> {
    std::env::var_os("XDG_CONFIG_HOME")
        .filter(|dir| !dir.is_empty())
        .map(PathBuf::from)
        .or_else(|| {
            std::env::var_os("HOME")
                .filter(|dir| !dir.is_empty())
                .map(|home| Path::new(&home).join(".config"))
        })
        .map(|dir| dir.join("otelo"))
}

pub fn require_config_directory() -> anyhow::Result<PathBuf> {
    find_config_directory()
        .context("find the config directory: neither XDG_CONFIG_HOME nor HOME is set")
}
