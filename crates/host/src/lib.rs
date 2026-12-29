mod identity;
mod linux;
mod mapping;
#[cfg(target_os = "linux")]
mod reader;
mod snapshot;

use opentelemetry_proto::tonic::collector::metrics::v1::ExportMetricsServiceRequest;
use otelo_indexed_storage::{PipelineReading, StorageSize};

pub use identity::HostIdentity;
pub use linux::LinuxFiles;
pub use mapping::SnapshotMapper;
#[cfg(target_os = "linux")]
pub use reader::MachineReader;
pub use snapshot::{
    CgroupMemory, CpuTicks, Filesystem, Interface, LoadAverage, Memory, ProcessUsage, Services,
    Snapshot, Swap, Unit,
};

pub struct Collector {
    #[cfg(target_os = "linux")]
    machine_reader: MachineReader,
    snapshot_mapper: SnapshotMapper,
}

impl Collector {
    #[cfg_attr(
        not(target_os = "linux"),
        expect(clippy::missing_const_for_fn, reason = "on Linux it reads the machine")
    )]
    pub fn new(host: HostIdentity) -> anyhow::Result<Self> {
        Ok(Self {
            #[cfg(target_os = "linux")]
            machine_reader: MachineReader::new()?,
            snapshot_mapper: SnapshotMapper::new(host),
        })
    }

    // Reads files and runs commands, so an async caller has to give it a thread that may block.
    pub fn collect_request(
        &mut self,
        recorded_at: i64,
        storage_size: Option<StorageSize>,
        pipeline: Option<&PipelineReading>,
    ) -> anyhow::Result<ExportMetricsServiceRequest> {
        #[cfg(target_os = "linux")]
        let snapshot = Some(self.machine_reader.read_snapshot()?);
        #[cfg(not(target_os = "linux"))]
        let snapshot = None;
        Ok(self.snapshot_mapper.map_snapshot_to_request(
            recorded_at,
            snapshot.as_ref(),
            storage_size,
            pipeline,
        ))
    }
}
