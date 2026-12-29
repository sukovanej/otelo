use std::collections::BTreeMap;

use opentelemetry_proto::tonic::collector::metrics::v1::ExportMetricsServiceRequest;
use opentelemetry_proto::tonic::metrics::v1::{
    AggregationTemporality, Gauge, Histogram, HistogramDataPoint, Metric, NumberDataPoint,
    ResourceMetrics, ScopeMetrics, Sum, metric, number_data_point,
};
use otelo_indexed_storage::{
    DURATION_BUCKET_BOUNDS_SECONDS, DurationCounts, PipelineReading, SignalReading, StorageSize,
};
use otelo_query::Signal;

use crate::identity::{HostIdentity, string_key_value};
use crate::snapshot::{
    CpuTicks, Filesystem, Interface, Memory, ProcessUsage, Services, Snapshot, Unit,
};

const OTELO_SERVICE_NAME: &str = "otelo";

const BYTES_UNIT: &str = "By";
const SECONDS_UNIT: &str = "s";
const RATIO_UNIT: &str = "1";
const REQUESTS_UNIT: &str = "{request}";
const FRAMES_UNIT: &str = "{frame}";
const RECORDS_UNIT: &str = "{record}";
// The OpenTelemetry Collector gives the load averages this unit.
const THREADS_UNIT: &str = "{thread}";

// A filesystem of these types has no disk behind it. squashfs is how Ubuntu mounts each snap.
const FILESYSTEM_TYPES_WITHOUT_DISK: [&str; 8] = [
    "tmpfs", "devtmpfs", "overlay", "squashfs", "devfs", "autofs", "proc", "sysfs",
];

const LOOPBACK_INTERFACE_NAMES: [&str; 2] = ["lo", "lo0"];

pub struct SnapshotMapper {
    host: HostIdentity,
    previous_cpu_ticks: Option<CpuTicks>,
}

impl SnapshotMapper {
    #[must_use]
    pub const fn new(host: HostIdentity) -> Self {
        Self {
            host,
            previous_cpu_ticks: None,
        }
    }

    pub fn map_snapshot_to_request(
        &mut self,
        recorded_at: i64,
        snapshot: Option<&Snapshot>,
        storage_size: Option<StorageSize>,
        pipeline: Option<&PipelineReading>,
    ) -> ExportMetricsServiceRequest {
        let mut otelo_metrics = TickMetrics::new(recorded_at);
        let service_metrics = snapshot.map_or_else(Vec::new, |snapshot| {
            self.push_cpu_utilization(&mut otelo_metrics, snapshot.cpu_ticks);
            push_load_average(&mut otelo_metrics, snapshot);
            push_memory(&mut otelo_metrics, snapshot.memory);
            push_swap(&mut otelo_metrics, snapshot);
            push_filesystems(&mut otelo_metrics, &snapshot.filesystems);
            push_interfaces(&mut otelo_metrics, &snapshot.interfaces);
            push_process_usage(&mut otelo_metrics, snapshot.otelo_process);
            map_services(recorded_at, &snapshot.services)
        });
        if let Some(storage_size) = storage_size {
            push_storage_size(&mut otelo_metrics, storage_size);
        }
        if let Some(pipeline) = pipeline {
            for signal in Signal::ALL {
                push_pipeline_of_signal(&mut otelo_metrics, signal, pipeline.of_signal(signal));
            }
        }
        let mut resource_metrics =
            vec![self.resource_metrics_of_service(OTELO_SERVICE_NAME, otelo_metrics)];
        for (service, tick_metrics) in service_metrics {
            resource_metrics.push(self.resource_metrics_of_service(&service, tick_metrics));
        }
        ExportMetricsServiceRequest { resource_metrics }
    }

    fn resource_metrics_of_service(
        &self,
        service: &str,
        tick_metrics: TickMetrics,
    ) -> ResourceMetrics {
        ResourceMetrics {
            resource: Some(self.host.resource_of_service(service)),
            scope_metrics: vec![ScopeMetrics {
                metrics: tick_metrics.metrics,
                ..ScopeMetrics::default()
            }],
            ..ResourceMetrics::default()
        }
    }

    // The shares need two readings, so the first snapshot gives none.
    fn push_cpu_utilization(&mut self, metrics: &mut TickMetrics, ticks: CpuTicks) {
        let Some(previous_ticks) = self.previous_cpu_ticks.replace(ticks) else {
            return;
        };
        let ticks_since = |now: u64, before: u64| now.saturating_sub(before);
        let ticks_by_mode = [
            ("user", ticks_since(ticks.user, previous_ticks.user)),
            ("nice", ticks_since(ticks.nice, previous_ticks.nice)),
            ("system", ticks_since(ticks.system, previous_ticks.system)),
            (
                "interrupt",
                ticks_since(ticks.irq, previous_ticks.irq)
                    + ticks_since(ticks.softirq, previous_ticks.softirq),
            ),
            ("iowait", ticks_since(ticks.iowait, previous_ticks.iowait)),
            ("steal", ticks_since(ticks.steal, previous_ticks.steal)),
            ("idle", ticks_since(ticks.idle, previous_ticks.idle)),
        ];
        let all_ticks: u64 = ticks_by_mode.iter().map(|(_, ticks)| ticks).sum();
        if all_ticks == 0 {
            return;
        }
        #[expect(clippy::cast_precision_loss, reason = "the ticks of 15 seconds")]
        for (mode, mode_ticks) in ticks_by_mode {
            metrics.push_gauge(
                "system.cpu.utilization",
                RATIO_UNIT,
                &[("cpu.mode", mode)],
                mode_ticks as f64 / all_ticks as f64,
            );
        }
    }
}

fn map_services(recorded_at: i64, services: &Services) -> Vec<(String, TickMetrics)> {
    match services {
        Services::Unavailable => Vec::new(),
        Services::Cgroups {
            units,
            otelo_unit_name,
        } => units
            .iter()
            .filter(|unit| otelo_unit_name.as_deref() != Some(unit.name.as_str()))
            .map(|unit| (unit.name.clone(), metrics_of_unit(recorded_at, unit)))
            .collect(),
    }
}

struct TickMetrics {
    recorded_at: i64,
    metrics: Vec<Metric>,
}

impl TickMetrics {
    const fn new(recorded_at: i64) -> Self {
        Self {
            recorded_at,
            metrics: Vec::new(),
        }
    }

    fn push_point(
        &mut self,
        name: &str,
        unit: &str,
        attribute_pairs: &[(&str, &str)],
        value: number_data_point::Value,
        data_of_kind: fn(Vec<NumberDataPoint>) -> metric::Data,
    ) {
        let recorded_at = u64::try_from(self.recorded_at).unwrap_or(0);
        let point = NumberDataPoint {
            attributes: attribute_pairs
                .iter()
                .map(|&(key, value)| string_key_value(key, value.to_owned()))
                .collect(),
            time_unix_nano: recorded_at,
            value: Some(value),
            ..NumberDataPoint::default()
        };
        self.metrics.push(Metric {
            name: name.into(),
            unit: unit.into(),
            data: Some(data_of_kind(vec![point])),
            ..Metric::default()
        });
    }

    fn push_gauge(&mut self, name: &str, unit: &str, attribute_pairs: &[(&str, &str)], value: f64) {
        self.push_point(
            name,
            unit,
            attribute_pairs,
            number_data_point::Value::AsDouble(value),
            |data_points| metric::Data::Gauge(Gauge { data_points }),
        );
    }

    fn push_level(&mut self, name: &str, unit: &str, attribute_pairs: &[(&str, &str)], value: u64) {
        self.push_point(
            name,
            unit,
            attribute_pairs,
            number_data_point::Value::AsInt(i64::try_from(value).unwrap_or(i64::MAX)),
            |data_points| cumulative_sum(data_points, false),
        );
    }

    fn push_counter(
        &mut self,
        name: &str,
        unit: &str,
        attribute_pairs: &[(&str, &str)],
        total: f64,
    ) {
        self.push_point(
            name,
            unit,
            attribute_pairs,
            number_data_point::Value::AsDouble(total),
            |data_points| cumulative_sum(data_points, true),
        );
    }
}

impl TickMetrics {
    fn push_durations(
        &mut self,
        name: &str,
        attribute_pairs: &[(&str, &str)],
        durations: &DurationCounts,
    ) {
        let point = HistogramDataPoint {
            attributes: attribute_pairs
                .iter()
                .map(|&(key, value)| string_key_value(key, value.to_owned()))
                .collect(),
            time_unix_nano: u64::try_from(self.recorded_at).unwrap_or(0),
            count: durations.count(),
            sum: Some(durations.sum.as_secs_f64()),
            bucket_counts: durations.bucket_counts.to_vec(),
            explicit_bounds: DURATION_BUCKET_BOUNDS_SECONDS.to_vec(),
            ..HistogramDataPoint::default()
        };
        self.metrics.push(Metric {
            name: name.into(),
            unit: SECONDS_UNIT.into(),
            data: Some(metric::Data::Histogram(Histogram {
                data_points: vec![point],
                aggregation_temporality: AggregationTemporality::Cumulative as i32,
            })),
            ..Metric::default()
        });
    }
}

const fn cumulative_sum(data_points: Vec<NumberDataPoint>, is_monotonic: bool) -> metric::Data {
    metric::Data::Sum(Sum {
        data_points,
        aggregation_temporality: AggregationTemporality::Cumulative as i32,
        is_monotonic,
    })
}

fn push_load_average(metrics: &mut TickMetrics, snapshot: &Snapshot) {
    let load_average = snapshot.load_average;
    for (name, threads) in [
        ("system.cpu.load_average.1m", load_average.one_minute),
        ("system.cpu.load_average.5m", load_average.five_minutes),
        ("system.cpu.load_average.15m", load_average.fifteen_minutes),
    ] {
        metrics.push_gauge(name, THREADS_UNIT, &[], threads);
    }
}

fn push_memory(metrics: &mut TickMetrics, memory: Memory) {
    // The OpenTelemetry Collector counts the slab the kernel can give back as cache.
    let cache_bytes = memory.cached_bytes + memory.reclaimable_slab_bytes;
    let used_bytes = memory
        .total_bytes
        .saturating_sub(memory.free_bytes)
        .saturating_sub(cache_bytes)
        .saturating_sub(memory.buffers_bytes);
    for (state, bytes) in [
        ("used", used_bytes),
        ("free", memory.free_bytes),
        ("cached", cache_bytes),
        ("buffers", memory.buffers_bytes),
    ] {
        metrics.push_level(
            "system.memory.usage",
            BYTES_UNIT,
            &[("system.memory.state", state)],
            bytes,
        );
    }
    metrics.push_level("system.memory.limit", BYTES_UNIT, &[], memory.total_bytes);
}

fn push_swap(metrics: &mut TickMetrics, snapshot: &Snapshot) {
    let swap = snapshot.swap;
    if swap.used_bytes + swap.free_bytes == 0 {
        return;
    }
    for (state, bytes) in [("used", swap.used_bytes), ("free", swap.free_bytes)] {
        metrics.push_level(
            "system.paging.usage",
            BYTES_UNIT,
            &[("system.paging.state", state)],
            bytes,
        );
    }
}

fn push_filesystems(metrics: &mut TickMetrics, filesystems: &[Filesystem]) {
    let mut shortest_mounted_by_device: BTreeMap<&str, &Filesystem> = BTreeMap::new();
    for filesystem in filesystems {
        let filesystem_type = filesystem.filesystem_type.as_str();
        if filesystem.total_bytes == 0 || FILESYSTEM_TYPES_WITHOUT_DISK.contains(&filesystem_type) {
            continue;
        }
        let mount_point_sort_key = |filesystem: &Filesystem| {
            (
                filesystem.mount_point.as_os_str().len(),
                filesystem.mount_point.clone(),
            )
        };
        shortest_mounted_by_device
            .entry(&filesystem.device)
            .and_modify(|shortest_mounted| {
                if mount_point_sort_key(filesystem) < mount_point_sort_key(shortest_mounted) {
                    *shortest_mounted = filesystem;
                }
            })
            .or_insert(filesystem);
    }
    let mut shown_filesystems: Vec<&Filesystem> =
        shortest_mounted_by_device.into_values().collect();
    shown_filesystems.sort_by(|a, b| a.mount_point.cmp(&b.mount_point));
    for filesystem in shown_filesystems {
        let mount_point = filesystem.mount_point.to_string_lossy();
        let used_bytes = filesystem
            .total_bytes
            .saturating_sub(filesystem.available_bytes);
        for (state, bytes) in [("used", used_bytes), ("free", filesystem.available_bytes)] {
            metrics.push_level(
                "system.filesystem.usage",
                BYTES_UNIT,
                &[
                    ("system.device", &filesystem.device),
                    ("system.filesystem.mountpoint", &mount_point),
                    ("system.filesystem.type", &filesystem.filesystem_type),
                    ("system.filesystem.state", state),
                ],
                bytes,
            );
        }
    }
}

fn push_interfaces(metrics: &mut TickMetrics, interfaces: &[Interface]) {
    let mut shown_interfaces: Vec<&Interface> = interfaces
        .iter()
        .filter(|interface| !LOOPBACK_INTERFACE_NAMES.contains(&interface.name.as_str()))
        .filter(|interface| interface.received_bytes + interface.transmitted_bytes > 0)
        .collect();
    shown_interfaces.sort_by(|a, b| a.name.cmp(&b.name));
    for interface in shown_interfaces {
        #[expect(clippy::cast_precision_loss, reason = "a byte count far below 2^53")]
        for (direction, bytes) in [
            ("receive", interface.received_bytes),
            ("transmit", interface.transmitted_bytes),
        ] {
            metrics.push_counter(
                "system.network.io",
                BYTES_UNIT,
                &[
                    ("network.interface.name", &interface.name),
                    ("network.io.direction", direction),
                ],
                bytes as f64,
            );
        }
    }
}

fn push_process_usage(metrics: &mut TickMetrics, usage: ProcessUsage) {
    metrics.push_counter(
        "process.cpu.time",
        SECONDS_UNIT,
        &[],
        usage.cpu_time.as_secs_f64(),
    );
    metrics.push_level(
        "process.memory.usage",
        BYTES_UNIT,
        &[],
        usage.resident_bytes,
    );
}

fn metrics_of_unit(recorded_at: i64, unit: &Unit) -> TickMetrics {
    let mut metrics = TickMetrics::new(recorded_at);
    metrics.push_counter(
        "process.cpu.time",
        SECONDS_UNIT,
        &[],
        unit.cpu_time.as_secs_f64(),
    );
    if let Some(memory) = unit.memory {
        metrics.push_level(
            "process.memory.usage",
            BYTES_UNIT,
            &[],
            memory.anonymous_bytes,
        );
        metrics.push_level(
            "process.cgroup.memory.usage",
            BYTES_UNIT,
            &[],
            memory.charged_bytes,
        );
    }
    metrics
}

fn push_storage_size(metrics: &mut TickMetrics, storage_size: StorageSize) {
    for (file_kind, bytes) in [
        ("journal", storage_size.journal_bytes),
        ("telemetry", storage_size.telemetry_bytes),
        ("state", storage_size.state_bytes),
    ] {
        metrics.push_level(
            "otelo.storage.size",
            BYTES_UNIT,
            &[("otelo.storage.file", file_kind)],
            bytes,
        );
    }
}

#[expect(clippy::cast_precision_loss, reason = "a count below 2^53")]
fn push_pipeline_of_signal(metrics: &mut TickMetrics, signal: Signal, reading: &SignalReading) {
    let signal = ("otelo.signal", signal.name());
    let with_outcome = |outcome| [signal, ("otelo.telemetry.outcome", outcome)];
    for (outcome, total) in [
        ("journaled", reading.requests.journaled),
        ("refused", reading.requests.refused),
    ] {
        metrics.push_counter(
            "otelo.telemetry.received_requests",
            REQUESTS_UNIT,
            &with_outcome(outcome),
            total as f64,
        );
    }
    metrics.push_counter(
        "otelo.telemetry.journaled_bytes",
        BYTES_UNIT,
        &[signal],
        reading.journaled_bytes as f64,
    );
    metrics.push_durations(
        "otelo.telemetry.journal_sync.duration",
        &[signal],
        &reading.journal_sync_waits,
    );
    for (outcome, total) in [
        ("indexed", reading.frames.indexed),
        ("skipped", reading.frames.skipped),
        ("undecodable", reading.frames.undecodable),
    ] {
        metrics.push_counter(
            "otelo.telemetry.indexed_frames",
            FRAMES_UNIT,
            &with_outcome(outcome),
            total as f64,
        );
    }
    for (outcome, total) in [
        ("written", reading.records.written),
        ("skipped", reading.records.skipped),
        ("rejected", reading.records.rejected),
    ] {
        metrics.push_counter(
            "otelo.telemetry.indexed_records",
            RECORDS_UNIT,
            &with_outcome(outcome),
            total as f64,
        );
    }
    metrics.push_durations(
        "otelo.telemetry.index_transaction.duration",
        &[signal],
        &reading.index_transactions,
    );
    metrics.push_gauge(
        "otelo.telemetry.index_lag",
        SECONDS_UNIT,
        &[signal],
        reading.index_lag.as_secs_f64(),
    );
}
