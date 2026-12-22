## Worked example: four 5 MP cameras for 30 days

> [!ASSUMPTION] Inputs and assumptions
> - 4 cameras, each 5 MP `Mono8`, 20 fps. "5 MP" is taken as exactly 5,000,000 px (a real 2448 × 2048 sensor is 0.27 % larger).
> - Raw storage, no compression (CR = 1), no row padding.
> - One 8-hour shift per day, every frame of the shift recorded (duty cycle 1 within the shift).
> - Retention 30 days → 30 shifts kept on disk.
> - Decimal units (1 TB = $10^{12}$ B); binary values given as TiB ($2^{40}$ B).

**Step 1 — bytes per image.** $5{,}000{,}000 \times 1 \text{ B} = 5{,}000{,}000$ B = 5 MB (4.768 MiB).

**Step 2 — data rate.** Per camera: $5 \text{ MB} \times 20 = 100$ MB/s. All cameras: $4 \times 100 = 400$ MB/s = 3.2 Gbit/s.

**Step 3 — capacity per period.**

| Period | Calculation | Decimal | Binary |
|---|---|---|---|
| 1 second | 400 MB/s × 1 s | 400 MB | 381.47 MiB |
| 1 minute | 400 MB × 60 | 24 GB | 22.35 GiB |
| 1 hour | 400 MB × 3,600 | 1.44 TB | 1.310 TiB |
| 1 shift (8 h) | 1.44 TB × 8 | 11.52 TB | 10.477 TiB |
| 1 day (1 shift) | = 1 shift | 11.52 TB | 10.477 TiB |
| 30-day retention | 11.52 TB × 30 | **345.6 TB** | **314.32 TiB** |

**Step 4 — number of images.** Per shift: $4 \times 20 \times 28{,}800 = 2{,}304{,}000$ images. Over 30 days: $2{,}304{,}000 \times 30 = 69{,}120{,}000$ images.

**Step 5 — metadata overhead.** With a 1 KB JSON sidecar per image and ≈ 2 KB of average allocation slack: $69{,}120{,}000 \times 3 \text{ KB} \approx 0.21$ TB — about 0.06 %. Total ≈ 345.8 TB.

**Step 6 — free-space margin.** Filesystems and RAID rebuilds behave badly when nearly full; keep ≈ 20 % free:

$$
C_{usable} = \frac{345.8}{0.8} = 432.3 \text{ TB} \;(\approx 393.2 \text{ TiB})
$$

> [!CALCULATED] Check
> $345.6 \times 10^{12} / 2^{40} = 314.32$ TiB; $432.3 \times 10^{12} / 2^{40} = 393.2$ TiB. The TB→TiB conversion alone removes 9.05 % of the headline number — plan in one system and label it.

**Step 7 — hardware sketch.** With 20 TB HDDs in RAID 6 (two parity drives): $432.3 / 20 = 21.6$ → 22 data drives + 2 parity = **24 drives** (one 24-bay chassis). Sustained write per data drive: $400 / 22 \approx 18$ MB/s on average — easy for the drives, but parity computation, file creation rate and rebuild behaviour must be verified.

```widget
diagram:m16-ring-buffer
```

### What-if variations

| Change | Effect on 30-day capacity |
|---|---|
| Three shifts (24/7) | × 3 → 1,036.8 TB |
| Line runs 85 % of the shift | × 0.85 → 293.76 TB |
| Lossless compression ≈ 1.5:1 (estimate) | ÷ 1.5 → 230.4 TB |
| JPEG ≈ 15:1 for review copies (estimate) | ÷ 15 → 23.04 TB |
| Store only NG images (2 % of frames) | × 0.02 → 6.91 TB |
| `Mono12p` instead of `Mono8` | × 1.5 → 518.4 TB |
| 2448 × 2048 instead of 5,000,000 px | × 1.0027 → 346.5 TB |

The cheapest terabyte is the one you never write: event-based recording and region-of-interest crops beat every storage technology on cost.

## Recording time from available space

The reverse question — how long can I record? — is a single division:

$$
t_{rec} = \frac{C_{available}}{R \cdot d / \text{CR}}
$$

```widget
calc:recording-time
```

> [!EXAMPLE] Hot-tier NVMe for the example system
> - A 3.84 TB NVMe drive kept 10 % free offers 3.456 TB: $3.456 \times 10^{12} / 400 \times 10^{6} = 8{,}640$ s = **2.4 h** — not even one shift.
> - A 15.36 TB NVMe drive kept 10 % free offers 13.824 TB: $13.824 \times 10^{12} / 400 \times 10^{6} = 34{,}560$ s = **9.6 h** — one shift plus margin.
> - The archive copy can then run during the 16 h between shifts at $11.52 \text{ TB} / 57{,}600 \text{ s} = 200$ MB/s.

This **tiered** design — fast hot tier sized for one shift, slower high-capacity archive sized for retention — is the usual industrial pattern.
