---
created: 2026-09-27T19:27:32Z
parent: ./design.md
---
# Platforms

A server runs Linux. The daemon also runs on macOS, but only for development on a Mac, and collects no host metrics there. The CLI runs anywhere, Windows included. Releases cover Linux on aarch64 and x86_64, and macOS on Apple silicon. [[./design.md]] has the rest of the product.

## What differs

| Part | Linux | macOS |
|---|---|---|
| What runs `otelo serve` | a systemd unit | a terminal |
| Root directory | `/var/lib/otelo` | `/usr/local/var/otelo` |
| `host.name` | `/proc/sys/kernel/hostname` | none |
| `host.id` | `/etc/machine-id`, or else `/var/lib/dbus/machine-id` | none |
| Storage and pipeline of otelo | yes | yes |
| Every other host metric | as below | none |

## Host metrics on Linux

| Part | Source |
|---|---|
| CPU utilization | by mode, from the change of the first line of `/proc/stat` between two ticks |
| Memory | `free`, `cached`, and `buffers` from `/proc/meminfo`, and `used` as the rest of the total |
| Load, swap, filesystems, network | `sysinfo` |
| Which services exist | every `*.service` directory under `/sys/fs/cgroup/system.slice` and the slices in it, whose `cgroup.events` says `populated 1` |
| CPU and memory of a service | `usage_usec` of `cpu.stat`, `anon` of `memory.stat`, and `memory.current` of its cgroup |
| CPU and memory of otelo | `sysinfo`, for its own PID |

`/proc` and cgroup v2 give more than `sysinfo` where the collector reads them:

- `/proc/stat` splits the CPU time by mode. `sysinfo` gives one total, which hides `iowait` and `steal`.
- `/proc/meminfo` has `cached` and `buffers`. `cached` is `Cached` plus `SReclaimable`, as the OpenTelemetry Collector counts it.
- The kernel counts the CPU time of a cgroup itself, so the number of a service never drops when one of its processes exits, and nothing walks a process tree. A service needs no entry in a flag or a file, because its directory is there while it runs.

Service metrics need cgroup v2, which Ubuntu 24.04 mounts by default. On a machine without it the collector says so once in its log and sends the rest.

## Where the code differs

`sysinfo` is a dependency on Linux only, because on macOS it links Apple's frameworks and the build of the Mac binary on Linux has none. So `MachineReader` in `otelo-host` compiles on Linux only, and a Mac checks nothing in it. The files under `/proc` and the cgroups have a reader of their own, `LinuxFiles`, which compiles everywhere, so its tests run on a Mac. The mapping from a `Snapshot` to metric points is the same code everywhere, and takes no snapshot on macOS.

## Testing

- macOS: `mise check` runs every test natively.
- Linux: a Lima VM with Ubuntu 24.04, the same system as the droplet. Lima forwards the VM's ports to the Mac's `localhost`, so an otelo in the VM receives OTLP from apps on the Mac.
- CI: `.github/workflows/ci.yml` runs the Rust and the web checks on Linux only. Nothing in CI runs the tests on macOS. The build of the archives compiles the macOS client on Linux, for each canary and for a pull request that changes the dependencies, the toolchain, or the workflows. [[./release.md]] has that build.
