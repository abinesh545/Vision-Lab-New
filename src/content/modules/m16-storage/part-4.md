## Decimal and binary capacity

Drive manufacturers use decimal units; many operating systems display binary values with decimal-looking labels.

| Marketed | Bytes | TiB | Shown by Windows as |
|---|---|---|---|
| 1 TB | $10^{12}$ | 0.9095 | "931 GB" |
| 4 TB | $4 \times 10^{12}$ | 3.638 | "3.63 TB" |
| 20 TB | $2 \times 10^{13}$ | 18.19 | "18.1 TB" |
| 345.6 TB (example) | $3.456 \times 10^{14}$ | 314.3 | — |

> [!VERIFIED] Binary prefixes
> 1 TiB = $2^{40}$ B = 1,099,511,627,776 B, per IEC 80000-13; see NIST [Prefixes for binary multiples](https://physics.nist.gov/cuu/Units/binary.html). Hence 1 TB = 0.9095 TiB, a 9.05 % smaller number for the same bytes.

On top of this, the filesystem reserves space for metadata and journals (typically on the order of 1 % or less on large volumes — estimate), and RAID removes parity capacity.

## RAID basics for recording

### Engineering dossier: RAID

| Aspect | Detail |
|---|---|
| What is it? | Redundant Array of Independent Disks: several drives combined for capacity, speed and/or fault tolerance. |
| Why is it needed? | One drive is too small, too slow or too risky for weeks of production images. |
| Physical / mathematical principle | Striping spreads blocks over drives (parallel bandwidth); mirroring duplicates; parity (XOR, Reed–Solomon) reconstructs lost drives. |
| Internal operation | The controller or software splits each write into stripes and computes parity before writing. |
| Hardware involved | Hardware RAID controller/HBA, drives, chassis backplane; or software RAID (mdadm, Storage Spaces, ZFS). |
| Algorithms / protocols | RAID 0, 1, 5, 6, 10; ZFS RAID-Z1/Z2. |
| Input representation | Logical block writes. |
| Output representation | Data + redundancy across drives. |
| Interface to next component | Presented as one volume to the filesystem. |
| Key engineering parameters | Usable capacity, write penalty, rebuild time, drives tolerated to fail. |
| Selection & configuration | RAID 6 (or RAID-Z2) for large HDD archives; RAID 10 for write-heavy hot tiers; never RAID 0 for data you must keep. |
| Common misconceptions | "RAID is a backup" — it does not protect against deletion, ransomware or controller failure. |
| Limitations | Rebuilds of large HDDs take many hours to days and reduce write performance meanwhile. |
| Troubleshooting | Monitor SMART, rebuild status and write latency; test recording during a rebuild. |
| Industrial use | On-premise image archives, edge servers next to the line. |

| Level | Usable capacity (N drives of size D) | Drive failures tolerated | Write behaviour |
|---|---|---|---|
| RAID 0 | N·D | 0 | Fastest; any failure loses everything |
| RAID 1 / 10 | N·D / 2 | 1 per mirror pair | Good write speed, 50 % capacity |
| RAID 5 | (N − 1)·D | 1 | Parity write penalty; risky with large drives during rebuild |
| RAID 6 | (N − 2)·D | 2 | Double parity; standard for large HDD archives |

> [!CALCULATED] Example array
> 24 × 20 TB in RAID 6: $(24 - 2) \times 20 = 440$ TB usable before filesystem overhead (400.2 TiB) — just above the 432.3 TB required in the worked example.

## Retention and ring-buffer strategies

Retention means "keep at least X days, then delete". Implemented as a **ring buffer**: storage holds N periods; before period N+1 is written, the oldest is deleted.

| Strategy | How it works | Use |
|---|---|---|
| Time-based ring buffer | One folder/segment per hour or day; delete the oldest when the newest starts | Continuous line recording |
| Capacity watermark | Delete oldest files when free space < threshold (e.g. 20 %) | Robust fallback for any scheme |
| Event-based pre/post buffer | Keep the last N seconds in RAM; persist only around a trigger (NG part, alarm) | Black-box recording, rare defects |
| Tiered retention | Full-resolution for 7 days, JPEG previews for 1 year, NG raw forever | Balances cost and traceability |
| Hierarchical (hot/cold) | NVMe for the current shift, HDD for 30 days, cloud/tape for compliance | Large plants |

> [!TIP] Delete whole segments, not single files
> Deleting millions of individual files is itself a heavy metadata workload. Organise recordings so that retention deletes one directory or one container file per hour.

> [!EXAMPLE] RAM pre-trigger buffer
> To keep 5 s before and after each NG event at 400 MB/s, the RAM ring needs $400 \text{ MB/s} \times 5 \text{ s} = 2$ GB per pre-trigger window (plus room for the post-trigger frames while they are written).

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Drops start after 1–10 minutes of recording | SSD SLC cache exhausted, page cache full | Test post-cache speed; use enterprise SSD or RAID |
| Drops at certain times of day | Backup, antivirus scan, Windows Update, indexing | Exclude recording paths; schedule maintenance |
| Archive fills days early | TB vs TiB, compression lower than planned, metadata growth | Recompute in one unit system; measure real CR |
| Slow deletes, stalls at midnight | Per-file retention of millions of files | Segment-based retention |
| Write speed halves after weeks | HDD inner tracks, fragmentation, SSD nearly full | Keep ≥ 20 % free; pre-allocate |
| Performance collapses during drive failure | RAID rebuild | Size for degraded mode; test it |
| SSD failed after months | Endurance (TBW) exceeded | Size by DWPD for the daily write volume |

## Summary

- Capacity $C = N_c \cdot S \cdot f \cdot t \cdot d / \text{CR} \cdot (1 + o)$; images $N = N_c f t d$.
- Example: 4 × 5 MP `Mono8` × 20 fps = 400 MB/s → 1.44 TB/h → 11.52 TB/shift → 345.6 TB (314.3 TiB) for 30 one-shift days; ≈ 432 TB usable with 20 % free space.
- Recording time $t = C_{available} / R$: a 15.36 TB NVMe holds ≈ 9.6 h at 400 MB/s with 10 % free.
- Size SSDs by post-SLC-cache sustained write and by endurance (DWPD/TBW), not by burst speed.
- Many small files cost metadata operations; use container files, segments and large aligned writes.
- 1 TB = 0.9095 TiB; RAID 6 usable = (N − 2)·D; RAID is not a backup.
- Retention is a ring buffer; delete whole segments; consider tiered and event-based retention.

## Revision questions

1. Compute the storage per hour and per 8-hour shift for 2 cameras, 12 MP `Mono8`, 10 fps.
2. Why is a 4 TB drive shown as about 3.63 TB in Windows?
3. How long can 3.456 TB of free space record a 400 MB/s stream?
4. What is SLC-cache exhaustion and why does it matter for continuous recording?
5. How many 20 TB drives in RAID 6 are needed for 432 TB usable?
6. An SSD is rated 1,200 TBW. How many days will it survive at 11.52 TB per day?
7. Why do millions of small files slow down both writing and retention?
8. How much RAM is needed for a 5-second pre-trigger buffer at 400 MB/s?
9. How does the duty cycle change the 30-day capacity when the line runs 85 % of the shift?
10. Why is RAID not a substitute for backup?
