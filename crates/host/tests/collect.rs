use otelo_host::{Collector, HostIdentity};
use otelo_indexed_storage::{Batch, PipelineMeters, Points, StorageSize};
use otelo_otlp::map::map_metrics_request;

fn newest_value(batch: &Batch, service: &str, name: &str) -> Option<f64> {
    batch
        .iter()
        .filter(|records| records.resource.service == service)
        .flat_map(|records| &records.metrics)
        .filter(|metric| metric.name == name)
        .find_map(|metric| match &metric.points {
            Points::Gauge(points) | Points::UpDown(points) | Points::Counter(_, points) => {
                points.last().map(|point| point.value)
            }
            Points::Histogram(..) => None,
        })
}

fn collect_two_batches() -> [Batch; 2] {
    let mut collector = Collector::new(HostIdentity::read_from_this_machine()).unwrap();
    let storage_size = StorageSize {
        journal_bytes: 3,
        telemetry_bytes: 1,
        state_bytes: 2,
    };
    [1, 2].map(|recorded_at| {
        map_metrics_request(
            collector
                .collect_request(
                    recorded_at,
                    Some(storage_size),
                    Some(&PipelineMeters::default().read_pipeline()),
                )
                .unwrap(),
        )
        .batch
    })
}

#[test]
fn sends_the_size_of_the_storage_on_every_platform() {
    let host = HostIdentity::read_from_this_machine();
    assert!(host.attributes().iter().any(|(key, _)| *key == "os.type"));
    for batch in &collect_two_batches() {
        assert_eq!(batch[0].resource.service, "otelo");
        assert!(newest_value(batch, "otelo", "otelo.storage.size").is_some());
    }
}

#[cfg(target_os = "linux")]
#[test]
fn reads_the_machine_the_test_runs_on() {
    let host = HostIdentity::read_from_this_machine();
    assert!(host.attributes().iter().any(|(key, _)| *key == "host.name"));
    let batches = collect_two_batches();
    for batch in &batches {
        assert!(newest_value(batch, "otelo", "system.memory.limit").unwrap() > 0.0);
        assert!(newest_value(batch, "otelo", "process.memory.usage").unwrap() > 0.0);
        assert!(newest_value(batch, "otelo", "system.cpu.load_average.1m").is_some());
    }
    let [first_cpu_time, second_cpu_time] =
        batches.map(|batch| newest_value(&batch, "otelo", "process.cpu.time").unwrap());
    assert!(second_cpu_time >= first_cpu_time);
}
