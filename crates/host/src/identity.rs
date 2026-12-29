use std::fs;

use opentelemetry_proto::tonic::common::v1::{AnyValue, KeyValue, any_value};
use opentelemetry_proto::tonic::resource::v1::Resource;

const HOSTNAME_PATH: &str = "/proc/sys/kernel/hostname";

// OpenTelemetry names these files as the sources of `host.id`.
const MACHINE_ID_PATHS: [&str; 2] = ["/etc/machine-id", "/var/lib/dbus/machine-id"];

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct HostIdentity {
    pub name: Option<String>,
    pub id: Option<String>,
    pub arch: &'static str,
    pub os_type: &'static str,
}

impl HostIdentity {
    #[must_use]
    pub fn read_from_this_machine() -> Self {
        Self {
            name: read_trimmed_file(HOSTNAME_PATH),
            id: MACHINE_ID_PATHS.into_iter().find_map(read_trimmed_file),
            arch: match std::env::consts::ARCH {
                "x86_64" => "amd64",
                "aarch64" => "arm64",
                "arm" => "arm32",
                arch => arch,
            },
            os_type: match std::env::consts::OS {
                "macos" => "darwin",
                os => os,
            },
        }
    }

    #[must_use]
    pub fn attributes(&self) -> Vec<(&'static str, String)> {
        [
            ("host.name", self.name.clone()),
            ("host.id", self.id.clone()),
            ("host.arch", Some(self.arch.to_owned())),
            ("os.type", Some(self.os_type.to_owned())),
        ]
        .into_iter()
        .filter_map(|(key, value)| Some((key, value?)))
        .collect()
    }

    #[must_use]
    pub fn resource_of_service(&self, service: &str) -> Resource {
        let attributes = std::iter::once(("service.name", service.to_owned()))
            .chain(self.attributes())
            .map(|(key, value)| string_key_value(key, value))
            .collect();
        Resource {
            attributes,
            ..Resource::default()
        }
    }
}

pub fn string_key_value(key: &str, value: String) -> KeyValue {
    KeyValue {
        key: key.into(),
        value: Some(AnyValue {
            value: Some(any_value::Value::StringValue(value)),
        }),
        ..KeyValue::default()
    }
}

fn read_trimmed_file(path: &str) -> Option<String> {
    let contents = fs::read_to_string(path).ok()?;
    Some(contents.trim().to_owned()).filter(|contents| !contents.is_empty())
}
