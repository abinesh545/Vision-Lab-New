## Sustained disk write throughput

### Engineering dossier: sustained write

| Aspect | Detail |
|---|---|
| What is it? | The write rate a storage device or array can maintain for the entire recording period, not only for the first seconds. |
| Why is it needed? | If the writer is slower than the camera on average, buffers fill and frames are dropped no matter how much RAM you add. |
| Physical / mathematical principle | HDD: rotational speed × linear bit density (faster on outer tracks). SSD: NAND program speed × parallelism, boosted temporarily by an SLC cache. |
| Internal operation | OS page cache → filesystem (allocation, journal) → driver queue → controller → media (platters or NAND, with FTL and garbage collection). |
| Hardware involved | HDD, SATA SSD, NVMe SSD, RAID/HBA controller, NAS over Ethernet. |
| Algorithms / protocols | AHCI/SATA, NVMe queues, RAID striping/parity, filesystem journaling, TRIM, write caching. |
| Input representation | A stream of frames or files at R B/s. |
| Output representation | Persisted data; write latency distribution. |
| Interface to next component | Archive/backup, network replication. |
| Key engineering parameters | Sustained sequential write after cache, write latency P99, IOPS for metadata, endurance (TBW, DWPD), temperature. |
| Selection & configuration | Choose drives on *post-cache* sustained write and endurance; write large aligned blocks; keep free space. |
| Common misconceptions | "7,000 MB/s NVMe ⇒ 7,000 MB/s for hours"; "RAID 0 of consumer SSDs is a recorder". |
| Limitations | SSD speed drops when full, hot or after cache exhaustion; HDD speed drops on inner tracks and with fragmentation. |
| Troubleshooting | Run a write test longer than the cache (e.g. 2× drive capacity of cache, or 30+ min) and log MB/s over time. |
| Industrial use | Line black-box recorders, high-speed burst recording, machine-learning data collection. |

```widget
calc:disk-write-throughput
```

### Device classes

> [!ESTIMATE] Representative sustained write rates
> The ranges below are typical, not guaranteed. Datasheet "up to" numbers are usually burst or in-cache values. Always confirm with long-duration tests on your exact model and firmware.

| Device | Interface ceiling | Typical sustained sequential write (estimate) | Notes |
|---|---|---|---|
| 7,200 rpm 3.5" HDD | SATA 6 Gbit/s → 600 MB/s | ≈ 200–280 MB/s outer tracks, roughly half on inner tracks | Seek-bound for small random files (≈ 100–200 IOPS) |
| SATA SSD (TLC) | 600 MB/s | ≈ 450–530 MB/s in cache; post-cache can fall well below | Limited by SATA itself |
| NVMe Gen3 ×4 (TLC) | ≈ 3.9 GB/s | ≈ 1–3 GB/s in cache; post-cache ≈ 0.5–1.5 GB/s | Throttles when hot |
| NVMe Gen4 ×4 (TLC) | ≈ 7.9 GB/s | ≈ 3–7 GB/s in cache; post-cache ≈ 1–3 GB/s | Heatsink needed |
| NVMe QLC | as above | post-cache can drop to ≈ 0.1–0.5 GB/s | Avoid for continuous recording |
| Enterprise NVMe (TLC, high DWPD) | as above | flat, specified steady-state write | Preferred hot tier |

> [!CALCULATED] Interface ceilings
> SATA III: $6 \text{ Gbit/s} \times 8/10 / 8 = 600$ MB/s. PCIe Gen3 ×4: $4 \times 8 \times 128/130 / 8 = 3.94$ GB/s. PCIe Gen4 ×4: 7.88 GB/s.

### SLC-cache exhaustion

Consumer TLC/QLC SSDs write incoming data first into a region operated as fast single-level cells (SLC cache). When the cache fills, the drive writes directly to TLC/QLC — often several times slower — while also migrating cache contents in the background. For the example system (400 MB/s for 8 h = 11.52 TB per shift), any cache of tens or hundreds of GB is exhausted within minutes; **only the post-cache rate matters**. A drive that benchmarks at 5 GB/s for 30 s may sustain less than the 400 MB/s needed.

### Endurance

SSDs wear out. Endurance is specified as TBW (terabytes written) or DWPD (drive writes per day over the warranty).

> [!EXAMPLE] Endurance check for 11.52 TB per day
> - Consumer 2 TB TLC drive rated ≈ 1,200 TBW (typical class value — check datasheet): $1{,}200 / 11.52 = 104$ days of life.
> - Enterprise 15.36 TB drive rated 1 DWPD for 5 years: $15.36 \times 365 \times 5 = 28{,}032$ TBW → $28{,}032 / 11.52 = 2{,}433$ days ≈ 6.7 years. ✓
> HDDs are rated by annual workload (e.g. ≈ 550 TB/year for many enterprise models) rather than TBW; 11.52 TB/day = 4,205 TB/year spread over 24 drives ≈ 175 TB/year/drive.

### Filesystem overhead and many small files

Every file costs metadata operations: directory entry, allocation, journal commit, close. At 80 large files per second (the example) this is negligible; at thousands of small crops per second it dominates and an HDD array collapses to its IOPS limit.

| Strategy | Effect |
|---|---|
| Container files (multi-page TIFF, HDF5, vendor sequence + index) | One open file, large sequential writes, far fewer metadata operations |
| Pre-allocate files or segments | Avoids fragmentation and allocation stalls |
| Write in large aligned blocks (≥ 1 MiB) | Fewer syscalls, better RAID stripe utilisation |
| Directory sharding (e.g. one folder per hour) | Avoids directories with millions of entries |
| Dedicated writer thread with a bounded queue | Decouples acquisition from disk latency spikes |
| Unbuffered / direct I/O for very high rates | Avoids page-cache double copy (validate per OS) |

> [!WARNING] Network storage
> Writing 400 MB/s to a NAS needs ≥ 10 GbE end to end (1 GbE delivers only ≈ 115 MB/s usable, estimate), and the NAS must sustain the rate under SMB/NFS. Record locally to a hot tier and replicate asynchronously.
