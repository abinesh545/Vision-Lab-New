Recording images turns a *rate* problem (MB/s, see [Camera Bandwidth Calculations](/learn/bandwidth)) into a *capacity* problem (TB) and a *sustained write* problem (MB/s for hours). Both must be solved: an array large enough for 30 days is useless if it cannot absorb 400 MB/s for a whole shift, and a fast NVMe drive is useless if it fills in two hours. This module builds the calculation chain from bytes per image to terabytes per month, then examines the storage hardware that must sustain it.

$$
\text{bytes per image} \rightarrow \text{B/s} \rightarrow \text{B/min} \rightarrow \text{B/h} \rightarrow \text{B/shift} \rightarrow \text{B/day} \rightarrow \text{B/retention period}
$$

Frame-size arithmetic is in [Image Size & Pixel Calculations](/learn/image-size); compression is in [Image Formats & Compression](/learn/formats-compression).

## Storage per unit of time

### Engineering dossier: recording capacity

| Aspect | Detail |
|---|---|
| What is it? | The total bytes produced by all recorded cameras over a time period, including metadata and filesystem overhead. |
| Why is it needed? | Traceability, re-inspection, algorithm development and regulatory evidence all need stored images; capacity is a large capital cost. |
| Physical / mathematical principle | Capacity = frame bytes × frames per second × cameras × recorded seconds × duty cycle ÷ compression ratio × (1 + overhead). |
| Internal operation | Frames flow from acquisition buffers to a writer thread, through the OS page cache and filesystem, to the drive's controller and media. |
| Hardware involved | RAM buffers, NVMe/SATA SSDs, HDDs, RAID controllers, NAS/SAN, network links. |
| Algorithms / protocols | Filesystems (NTFS, ext4, XFS), RAID levels, container formats (TIFF multi-page, HDF5, vendor sequence files), retention scripts. |
| Input representation | Frame size, fps, number of cameras, schedule, compression, retention days. |
| Output representation | Bytes per period; required usable and raw capacity; recording time for a given capacity. |
| Interface to next component | Archive tier, backup, network transfer to a central server. |
| Key engineering parameters | Sustained write MB/s, usable capacity, free-space margin, endurance (TBW/DWPD), retention period. |
| Selection & configuration | Size the hot tier for write speed and the archive for capacity; keep ≥ 15–20 % free space. |
| Common misconceptions | "A 20 TB disk stores 20 TiB"; "peak write speed in the SSD datasheet is sustainable for hours". |
| Limitations | Compressed sizes vary with content; plan for high percentiles. |
| Troubleshooting | Frame drops only after minutes of recording → cache exhaustion or full queue; check sustained write. |
| Industrial use | Black-box recorders for lines, defect archives, data collection for machine-learning training. |

### The basic equations

For $N_c$ identical cameras with frame size $S$ (bytes) at frame rate $f$:

$$
R = N_c \cdot S \cdot f \quad [\text{B/s}]
$$

$$
C(t) = R \cdot t \cdot d \cdot \frac{1}{\text{CR}} \cdot (1 + o)
$$

where $t$ is elapsed time in seconds, $d$ the **duty cycle** (fraction of time actually recorded, 0–1), CR the compression ratio (1 for raw) and $o$ the fractional metadata/filesystem overhead.

| Period | Seconds | Multiply B/s by |
|---|---|---|
| 1 minute | 60 | 60 |
| 1 hour | 3,600 | 3,600 |
| 8-hour shift | 28,800 | 28,800 |
| 24-hour day | 86,400 | 86,400 |
| 30-day month (24/7) | 2,592,000 | 2,592,000 |

Total images over a period:

$$
N_{img} = N_c \cdot f \cdot t \cdot d
$$

```widget
calc:storage-capacity
```

### Duty cycle

Very few systems record every frame 24/7. The duty cycle captures that:

- **Schedule**: one 8-hour shift per day = 8/24 = 33.3 % of calendar time.
- **Line utilisation**: line stopped, changeover, breaks — e.g. 85 % of the shift.
- **Event-based recording**: only NG parts, or N frames before/after an event — often < 5 %.

Multiply the factors: $0.333 \times 0.85 = 0.283$ of 24/7 capacity for the example above.

### Compression and metadata

- Raw `Mono8` or packed formats: CR = 1 (packing is already accounted for in $S$).
- Lossless PNG/TIFF-Deflate: CR typically ≈ 1.3–2.5 for real camera images (**estimate**, noise-dependent).
- JPEG for human review: CR often ≈ 8–20 vs the uncompressed equivalent (**estimate**, quality- and content-dependent).
- Metadata: per-image sidecar (JSON/CSV with timestamp, frame ID, part ID, results) of 0.5–2 KB, plus filesystem allocation slack — on average about half a cluster (e.g. ≈ 2 KiB with 4 KiB clusters) per file. Negligible for multi-megabyte images, significant for small crops.

> [!MISCONCEPTION] "Compression ratio from a test image is the archive ratio"
> Compression depends on content. A clean test target compresses far better than a noisy, textured production image. Measure CR on a representative day of production images and size for the 95th–99th percentile frame, not the mean.
