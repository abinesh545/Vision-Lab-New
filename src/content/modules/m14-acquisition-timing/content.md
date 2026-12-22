An industrial camera is a machine that converts **time** into **data**. Every frame starts with an exposure window, continues through a sensor readout, a trip across a cable, a landing in host memory and finally an algorithm that produces a decision. Frame rate, latency, motion blur, dropped frames and "the camera is slower than the datasheet says" are all consequences of how these stages are scheduled. This module builds that timing model from the bottom up so you can predict — before buying hardware — what frame rate and latency a system will actually achieve.

Prerequisites: pixel and frame sizes from [Image Size & Pixel Calculations](/learn/image-size) and the memory layout of a frame from [Digital Image Memory Architecture](/learn/image-memory). Link throughput is treated in depth in [Camera Bandwidth Calculations](/learn/bandwidth).

## The acquisition chain as a sequence of time intervals

Every frame passes through the same ordered stages. Writing them down with their durations is the single most useful habit in acquisition engineering.

| Stage | Symbol | What physically happens | Typical magnitude (illustrative) |
|---|---|---|---|
| Trigger latency | $t_{trig}$ | Edge detected on an opto-input or a command parsed, exposure scheduled | 1–50 µs hardware; 0.1–several ms software |
| Exposure | $t_{exp}$ | Photodiodes integrate photo-electrons | 5 µs – 100 ms |
| Sensor readout | $t_{ro}$ | Rows are transferred to column ADCs and digitised | 1–50 ms full frame |
| Camera processing | $t_{isp}$ | FPGA corrections, packing, optional ISP | µs – a few ms (often streamed) |
| Transmission | $t_{tx}$ | Bytes cross USB / Ethernet / CoaXPress into host RAM | frame bytes ÷ usable link rate |
| Host delivery | $t_{drv}$ | DMA completion, driver callback, buffer hand-over | 0.1–2 ms |
| Processing | $t_{proc}$ | Your algorithm | application dependent |

> [!PRINCIPLE] Throughput versus latency
> **Throughput** (frames per second) is limited by the **slowest stage** when stages are pipelined. **Latency** (time from event to result) is the **sum** of the stages a frame must traverse. Pipelining improves throughput; it never shortens the latency of an individual frame.

```widget
diagram:m14-pipeline-timing
```

## Frame rate and frame interval

| Aspect | Detail |
|---|---|
| What is it? | Frame rate (fps, Hz) is the number of frames acquired per second; the frame interval (frame period) $T = 1/f$ is the time between the starts of consecutive frames. |
| Why is it needed? | It determines how often a moving process is sampled, how much data is generated, and the maximum exposure available per frame. |
| Physical / mathematical principle | $T = 1/f$. Data rate $= W \cdot H \cdot \text{bytes/px} \cdot f$. Exposure cannot exceed the period (minus sensor overhead). |
| Internal operation | The camera's sequencer (FPGA or sensor timing generator) starts exposures either on an internal timer (free-run) or on trigger events. |
| Hardware involved | Sensor timing generator, camera FPGA, trigger input circuitry, link controller. |
| Algorithms / protocols | GenICam SFNC features such as `AcquisitionFrameRate`, `AcquisitionFrameRateEnable`, `ResultingFrameRate` (names vary by vendor). |
| Input representation | Requested fps or trigger events. |
| Output representation | Frames carrying a frame ID and timestamp. |
| Interface to next component | Each frame is a payload block on the transport layer (GVSP block, USB3 Vision bulk transfer, CXP stream packet). |
| Key engineering parameters | Requested vs resulting fps, frame period, exposure, readout time, link throughput. |
| Selection & configuration | Set exposure first (for image quality and blur), then the fps the process needs, then verify the camera's *resulting* frame rate. |
| Common misconceptions | "The datasheet fps is always achievable" — it is usually quoted for full-frame, minimum exposure, the fastest pixel format and an unshared link. |
| Limitations | Exposure, readout, link bandwidth, host processing, and trigger rate all cap the frame rate independently. |
| Troubleshooting | Read back the resulting frame rate; compare frame IDs and timestamps to detect drops. |
| Industrial use | Conveyor inspection (one frame per part), high-speed process monitoring, line-rate-matched web inspection. |

The conversion is trivial but must be second nature:

$$
T = \frac{1}{f} \qquad\Longleftrightarrow\qquad f = \frac{1}{T}
$$

| fps | Frame interval |
|---|---|
| 10 | 100 ms |
| 30 | 33.333 ms |
| 60 | 16.667 ms |
| 100 | 10 ms |
| 250 | 4 ms |
| 1 000 | 1 ms |

```widget
calc:fps-interval
```

> [!MISCONCEPTION] "60 fps means each frame is exposed for 1/60 s"
> The frame interval is 16.667 ms; the exposure can be anything from a few microseconds up to roughly the interval. Exposure is an independent parameter. In machine vision short exposures are the norm because they freeze motion; the remaining time in the period is simply not integrating light (global shutter) or is used to read out the previous frame.

## Exposure time

| Aspect | Detail |
|---|---|
| What is it? | The time window during which the photodiodes accumulate photo-generated charge for a frame. |
| Why is it needed? | Signal (and therefore SNR) is proportional to collected photons; exposure is one of the three knobs (light, aperture, exposure) setting signal level. |
| Physical / mathematical principle | Signal electrons $\mu_e = \eta \cdot \Phi \cdot A_{px} \cdot t_{exp}$ (quantum efficiency × photon flux × pixel area × time). Shot-noise-limited SNR grows as $\sqrt{t_{exp}}$. |
| Internal operation | Global shutter: all pixels reset, integrate and transfer to an in-pixel storage node simultaneously. Rolling shutter: each row starts and ends exposure offset by one row time. |
| Hardware involved | Photodiode, transfer gate, storage node (global shutter), reset transistor, timing generator. |
| Algorithms / protocols | `ExposureTime` (µs), `ExposureMode` = Timed or TriggerWidth, auto-exposure loops. |
| Input representation | Exposure in µs, or the width of a trigger pulse. |
| Output representation | Grey level proportional to $t_{exp}$ (until saturation). |
| Interface to next component | End of exposure starts (or permits) readout. |
| Key engineering parameters | Minimum exposure, exposure step, maximum exposure at the given fps, strobe output timing. |
| Selection & configuration | Choose the longest exposure that keeps motion blur below the tolerance; make up the remaining signal with light (strobing), not gain. |
| Common misconceptions | "Longer exposure is always better" — it increases blur and lowers the attainable fps in non-overlapped modes. |
| Limitations | Blur, dark current at long exposures, fps ceiling. |
| Troubleshooting | Images too dark at short exposure: add pulsed illumination synchronised to the exposure-active output. |
| Industrial use | Freezing motion on conveyors with 20–200 µs exposures and strobed LEDs. |

## Sensor readout time

Readout is the time needed to move every row of the frame through the column ADCs and into the camera's digital logic. For most CMOS sensors it is approximately

$$
t_{ro} \approx N_{rows} \cdot t_{row} + t_{overhead}
$$

where $t_{row}$ (the "line time") depends on the ADC conversion time, the pixel clock and the bit depth selected. Many sensors run their ADCs faster at 8 or 10 bits than at 12 bits, so changing the pixel format can change $t_{row}$.

> [!MODEL] Why readout scales with rows, not columns
> Modern CMOS image sensors use **column-parallel ADCs**: every column has its own converter (or a small shared group), so an entire row is digitised in one row time. Halving the *width* of the region of interest therefore rarely changes $t_{row}$, while halving the *height* halves $N_{rows}$ and roughly halves the readout time. This is a simplified model; some sensors also have per-row overheads or interface limits that dominate. Always read the resulting frame rate from the camera.

> [!NOTE] Readout is not the same as transmission
> Readout ends inside the camera. The pixels still have to travel through the camera FPGA and the link. On a bandwidth-starved link the camera stores the frame in its internal frame memory and transmits it more slowly than it was read out. The camera's maximum frame rate is the minimum of the sensor-limited and link-limited rates.

## Overlapped and non-overlapped exposure

| Aspect | Detail |
|---|---|
| What is it? | Overlapped mode exposes frame *n+1* while frame *n* is being read out; non-overlapped (sequential) mode waits until readout has finished before the next exposure starts. |
| Why is it needed? | Overlap removes the exposure time from the frame period, raising the maximum frame rate. |
| Physical / mathematical principle | A global-shutter pixel has an in-pixel storage node: once charge is transferred there, the photodiode can be reset and integrate again while the storage node waits to be read. |
| Internal operation | Charge transfer at end of exposure → storage node → row-by-row readout; meanwhile the photodiode starts the next integration. |
| Hardware involved | Global-shutter pixel (5T/8T designs or storage-gate pixels), sequencer. |
| Algorithms / protocols | Vendor features such as `OverlapMode`, `ExposureOverlapTimeMax`; on most cameras overlap is automatic. |
| Input representation | Exposure time, trigger period. |
| Output representation | Resulting frame rate. |
| Interface to next component | Readout of frame *n* feeds the transmission of frame *n*. |
| Key engineering parameters | $t_{exp}$, $t_{ro}$, sensor-specific overhead. |
| Selection & configuration | Use overlap for maximum throughput; note that in trigger-width mode the camera cannot plan the overlap in advance. |
| Common misconceptions | "Overlap reduces latency" — it does not; each frame still needs $t_{exp} + t_{ro}$. |
| Limitations | Triggers arriving during an ongoing exposure/readout are ignored or flagged as "overtrigger". |
| Troubleshooting | Missing frames at high trigger rates: check the camera's overtrigger / frame-trigger-wait events. |
| Industrial use | Every high-speed global-shutter inspection camera. |

> [!MODEL] Simplified maximum frame rate (global shutter, sensor-limited)
> Non-overlapped: $f_{max} \approx \dfrac{1}{t_{exp} + t_{ro}}$. Overlapped: $f_{max} \approx \dfrac{1}{\max(t_{exp},\, t_{ro})}$.
> This ignores fixed sensor overheads (often tens of µs), the link and the host. It is an upper bound for planning, not a datasheet value.

Basler documents the condition explicitly: images overlap whenever the frame period is shorter than exposure time + sensor readout time, and on most models overlap is enabled automatically ([Basler: Overlapping Image Acquisition](https://docs.baslerweb.com/overlapping-image-acquisition)).

### Worked example: sensor-limited and link-limited frame rate

> [!ASSUMPTION] Inputs
> Global-shutter sensor 2448 × 2048, row time $t_{row} = 4.0$ µs (assumed, illustrative), readout overhead ignored, exposure 2 ms, Mono8 (1 byte/px), no row padding, no chunk data. Usable USB 5Gbps payload throughput assumed to be 380 MB/s (an **estimate**; see [Camera Bandwidth Calculations](/learn/bandwidth)). Decimal MB = $10^6$ bytes.

> [!CALCULATED] Step by step
> 1. Readout: $t_{ro} = 2048 \times 4.0\ \mu s = 8.192$ ms.
> 2. Overlapped sensor limit: $1 / \max(2, 8.192)\ \text{ms} = 1/8.192\ \text{ms} = 122.07$ fps.
> 3. Non-overlapped sensor limit: $1/(2 + 8.192)\ \text{ms} = 1/10.192\ \text{ms} = 98.12$ fps.
> 4. Frame size: $2448 \times 2048 = 5\,013\,504$ px → 5 013 504 B = 5.0135 MB.
> 5. Data rate at 122.07 fps: $5.0135 \times 122.07 = 612.0$ MB/s — far above 380 MB/s.
> 6. Link limit: $380 / 5.0135 = 75.8$ fps.
> 7. Resulting maximum: $\min(122.07, 75.8) = 75.8$ fps. **The link, not the sensor, is the bottleneck.**

## Region of interest, binning and decimation

### Region of interest

| Aspect | Detail |
|---|---|
| What is it? | Reading out only a rectangular sub-window (`Width`, `Height`, `OffsetX`, `OffsetY`) of the sensor. |
| Why is it needed? | Fewer rows → shorter readout → higher fps; fewer pixels → less bandwidth, memory and processing. |
| Physical / mathematical principle | $t_{ro} \propto N_{rows}$ (column-parallel ADC model); bytes per frame $\propto W \cdot H$. |
| Internal operation | The sequencer skips addressing of rows outside the window (vertical ROI). Horizontal ROI is often only cropped in the FPGA after full-row conversion. |
| Hardware involved | Sensor row decoder, FPGA cropping logic. |
| Algorithms / protocols | GenICam `Width`, `Height`, `OffsetX`, `OffsetY`; width increments (e.g. multiples of 4, 8, 16 px) enforced by the sensor. |
| Input representation | ROI rectangle in sensor coordinates. |
| Output representation | Smaller frame; pixel (0,0) of the frame is pixel (OffsetX, OffsetY) of the sensor. |
| Interface to next component | Payload size changes — host buffers must be reallocated after an ROI change. |
| Key engineering parameters | Increment constraints, minimum height, resulting fps. |
| Selection & configuration | Reduce height for speed, width for bandwidth. Keep the region over the optical axis to minimise lens distortion where possible. |
| Common misconceptions | "Halving the width doubles the fps" — on most CMOS sensors only height affects sensor-limited fps. |
| Limitations | Smaller field of view; calibration must account for the offset. |
| Troubleshooting | Measurement offsets after an ROI change: the calibration was done in full-frame coordinates; add OffsetX/OffsetY. |
| Industrial use | Line-like ROIs (e.g. 2448 × 64) for high-speed edge tracking; laser-triangulation cameras reading only the laser band. |

Continuing the example above with a 2448 × 512 ROI: $t_{ro} = 512 \times 4\ \mu s = 2.048$ ms → sensor limit 488.3 fps (if $t_{exp} \le 2.048$ ms, overlapped). Frame bytes = 1 253 376 B; link limit = $380 \times 10^6 / 1\,253\,376 = 303.2$ fps. Again the link dominates, but the ROI has raised the achievable rate from 75.8 to 303.2 fps (×4, exactly the reduction in pixel count).

### Binning

Binning combines neighbouring pixels into one output pixel.

* **Charge-domain binning** (classic CCD, some CMOS) sums photo-charge *before* the output amplifier and ADC, so read noise is added once for the combined pixel.
* **Digital binning** (most CMOS) adds or averages the digitised values after the ADC, so read noise is added once per original pixel.

> [!CALCULATED] SNR gain for 2 × 2 binning
> Let one pixel collect $s$ electrons with read noise $\sigma_r$. Charge binning: signal $4s$, noise $\sqrt{4s + \sigma_r^2}$. Digital sum: signal $4s$, noise $\sqrt{4s + 4\sigma_r^2}$.
> * Shot-noise-limited ($s \gg \sigma_r^2$): both give SNR gain $4s/\sqrt{4s} \div (s/\sqrt{s}) = 2$.
> * Read-noise-limited ($s \ll \sigma_r^2$): charge binning gain $\approx 4$, digital binning gain $\approx 2$.

Binning halves resolution in each direction (4× fewer pixels for 2 × 2), so data rate falls by 4×. Vertical binning in the analogue domain can also raise the sensor-limited fps (fewer row conversions); digital binning usually does not shorten readout, but it reduces the link load. **Binning changes the effective pixel size**: the mm-per-pixel calibration doubles for 2 × 2 binning.

### Decimation (subsampling)

Decimation simply skips rows and/or columns (e.g. read every second row). It reduces data and, for vertical decimation, readout time — but it does **not** improve SNR and it introduces **aliasing** because the scene is no longer low-pass filtered before sampling. On a Bayer sensor decimation must skip pairs of rows/columns to preserve the CFA pattern. Use it for previews and alignment, not for metrology.

## Motion blur

| Aspect | Detail |
|---|---|
| What is it? | Smearing of a moving object's image because it moves during the exposure. |
| Why is it needed? | Blur directly limits edge-location accuracy and feature detectability; it must be budgeted like any other error. |
| Physical / mathematical principle | Object displacement during exposure $d = v \cdot t_{exp}$; in pixels, $b = v \, t_{exp} / s$ with $s$ the object-space pixel size (mm/px). |
| Internal operation | Each pixel integrates light from a strip of the object rather than a point; the edge spread function becomes a ramp of width $b$. |
| Hardware involved | Exposure control, strobe controller, lighting. |
| Algorithms / protocols | Strobe output (`LineSource = ExposureActive`), encoder-synchronised triggering. |
| Input representation | Velocity (mm/s), exposure (s), pixel size in object space (mm/px). |
| Output representation | Blur length in pixels. |
| Interface to next component | Blur sets the minimum feasible edge-detection uncertainty for the measurement algorithms of Module 24. |
| Key engineering parameters | Allowed blur (commonly ≤ 0.5–1 px for measurement; a few px for presence checks). |
| Selection & configuration | Fix the blur budget, solve for $t_{exp}$, then size the illumination to deliver enough photons in that time. |
| Common misconceptions | "A global shutter eliminates motion blur" — it eliminates *rolling-shutter skew*, not blur. Only short exposure or short light pulses reduce blur. |
| Limitations | Very short exposures need very bright (often overdriven strobe) lighting. |
| Troubleshooting | Edges sharper along the motion axis than across it → blur; halve exposure and double light to confirm. |
| Industrial use | Conveyor, web, bottle-line and robot-on-the-fly inspection. |

$$
b_{px} = \frac{v \cdot t_{exp}}{s_{mm/px}} \qquad\Rightarrow\qquad t_{exp,max} = \frac{b_{allowed} \cdot s_{mm/px}}{v}
$$

### Worked example: exposure for a conveyor

> [!ASSUMPTION] Inputs
> Conveyor speed $v = 500$ mm/s. Field of view 100 mm imaged across 2000 px → $s = 100/2000 = 0.05$ mm/px. Allowed blur 0.5 px.

> [!CALCULATED] Result
> * At $t_{exp} = 1$ ms: $b = 500 \times 0.001 / 0.05 = 10$ px — unusable for measurement.
> * At $t_{exp} = 100$ µs: $b = 500 \times 0.0001 / 0.05 = 1.0$ px.
> * Maximum exposure for 0.5 px: $t_{exp} = 0.5 \times 0.05 / 500 = 5 \times 10^{-5}$ s $= 50$ µs.
>
> Going from 1 ms to 50 µs cuts the collected light by 20× — this is why fast lines use pulsed LED illumination.

```widget
calc:motion-blur
```

### Rolling-shutter skew

A rolling-shutter sensor starts each row one row-time later than the previous one. For a sensor with 2048 rows and $t_{row} = 10$ µs the first and last rows begin exposure $2048 \times 10\ \mu s = 20.48$ ms apart. An object moving at 1 m/s travels 20.48 mm in that time, so vertical edges appear slanted. Skew is a geometric distortion separate from blur; it can be avoided with a global-shutter sensor or with a flash shorter than the row-reset interval while the sensor is in "global reset" mode.

## Triggering and synchronisation

| Aspect | Detail |
|---|---|
| What is it? | The mechanism that decides *when* an exposure begins: an internal timer (free-run), a software command, or an electrical edge (hardware trigger). |
| Why is it needed? | Images must be taken when the part is in the field of view, synchronised with lighting, encoders, other cameras or a PLC. |
| Physical / mathematical principle | Position error at the moment of exposure $\Delta x = v \cdot \Delta t$, where $\Delta t$ is trigger jitter. |
| Internal operation | Opto-isolated input → debounce/filter → optional delay → sequencer starts exposure. Software trigger: host command → driver → link → camera control channel → sequencer. |
| Hardware involved | Photo-eye, encoder, PLC output, opto-coupler, camera I/O, trigger controller, PTP-capable network. |
| Algorithms / protocols | SFNC `TriggerSelector = FrameStart`, `TriggerMode`, `TriggerSource = Line0/Software`, `TriggerActivation`, `TriggerDelay`, `LineDebouncerTime`; IEEE 1588 PTP for timestamp/action-command synchronisation (GigE Vision). |
| Input representation | Electrical edge or command. |
| Output representation | Exposure start; frame timestamp; optional "exposure active" output for strobes. |
| Interface to next component | Exposure. |
| Key engineering parameters | Trigger delay (fixed latency), jitter (variation), minimum trigger period, debounce time. |
| Selection & configuration | Hardware trigger for anything moving; software trigger only for static scenes or lab use. |
| Common misconceptions | "Software trigger is just as good if the PC is fast" — OS scheduling, USB/Ethernet packet timing and driver queues add ms-level, non-deterministic jitter. |
| Limitations | Triggers faster than the maximum frame rate are lost (overtrigger). |
| Troubleshooting | Part appears at varying positions → measure jitter with an oscilloscope on trigger input vs exposure-active output. |
| Industrial use | Photo-eye per part, encoder-divided triggers for web/line-scan, multi-camera sync from one trigger line. |

### Trigger modes

* **Free-running** (`TriggerMode = Off`): the camera exposes continuously at `AcquisitionFrameRate` (or as fast as it can). Simple; frames are not aligned with process events — you pick the "best" frame afterwards.
* **Software trigger**: the host issues `TriggerSoftware`. Latency and jitter depend on the OS and the link; treat as milliseconds, non-deterministic.
* **Hardware trigger**: an electrical edge on an input line. Fixed delay (typically microseconds) and jitter typically well below a microsecond to a few µs, depending on the camera — confirm in the datasheet.
* **Encoder-based triggering**: a rotary encoder on the conveyor generates pulses per mm; a divider issues one trigger every N pulses so images are spaced in *distance*, not time. Essential when the conveyor speed varies.

### Worked example: trigger jitter as position error

> [!CALCULATED] Hardware vs software trigger
> Part speed 1.5 m/s = 1500 mm/s.
> * Software trigger, jitter ±2 ms (assumed, typical order of magnitude for a non-real-time OS): $\Delta x = 1500 \times 0.002 = \pm 3$ mm.
> * Hardware trigger, jitter ±1 µs (assumed): $\Delta x = 1500 \times 10^{-6} = \pm 0.0015$ mm $= \pm 1.5$ µm.
>
> The same camera gives a 2000× better positional repeatability with a hardware trigger.

> [!TIP] Constant delay is harmless; jitter is not
> A fixed trigger delay simply shifts where the part is imaged and can be compensated by moving the photo-eye or setting `TriggerDelay`. Jitter cannot be calibrated away — it becomes positional noise in every image.

### Multi-camera synchronisation

Cameras viewing the same scene (stereo, multi-view inspection) must expose simultaneously. Options, in order of determinism: a shared hardware trigger line (sub-µs alignment); GigE Vision *action commands* scheduled against IEEE 1588 PTP-synchronised clocks; software triggers issued in sequence (worst — ms skew). Always verify synchronisation by comparing camera timestamps, and verify that all cameras use the same exposure start reference (some cameras timestamp at exposure end or at transfer start).

## Frame buffers, dropped frames and latency

| Aspect | Detail |
|---|---|
| What is it? | Memory regions where frames wait between stages: camera frame memory, driver buffer pool in host RAM, application queues. |
| Why is it needed? | Stages run at different and fluctuating speeds; buffers absorb short-term mismatches so no frame is lost. |
| Physical / mathematical principle | Queue theory: if average production rate exceeds average consumption, any finite buffer overflows; a buffer only absorbs *bursts*. Required depth ≈ burst duration × frame rate. |
| Internal operation | The driver DMA-writes each frame into an empty host buffer from the pool, marks it complete and hands it to the application; the application must return ("requeue") it. |
| Hardware involved | Camera DRAM, host controller/NIC DMA engines, host RAM, PCIe. |
| Algorithms / protocols | GenTL buffer handling (announce/queue/deliver), GigE Vision packet resend, USB3 Vision bulk transfers, `StreamBufferHandlingMode` (OldestFirst, NewestOnly, …). |
| Input representation | Frames from the link. |
| Output representation | Completed buffers delivered in order (or newest-only). |
| Interface to next component | Application processing threads. |
| Key engineering parameters | Number of buffers, buffer size (payload size incl. chunk data), handling mode, camera memory size. |
| Selection & configuration | Size the pool for the worst processing stall; use NewestOnly for low-latency control loops, OldestFirst when every frame must be inspected. |
| Common misconceptions | "More buffers fix dropped frames" — only if the drops are caused by bursts; a sustained rate mismatch just delays the inevitable and increases latency. |
| Limitations | Every queued frame adds one frame period of latency. |
| Troubleshooting | Gaps in frame IDs; incomplete-frame counters; GigE resend statistics; host CPU load spikes. |
| Industrial use | Every SDK-based acquisition application. |

### Where frames are dropped

1. **At the sensor**: triggers arrive while the camera is busy (overtrigger) — no frame is ever created.
2. **In the camera**: frame memory full because the link is slower than the sensor.
3. **On the link**: lost packets on GigE (switch overflow, NIC ring buffer overflow) produce incomplete frames; resends help only if spare bandwidth exists.
4. **In the host**: no free buffer in the driver pool because the application has not returned buffers.

Detect drops with the **frame ID** (block ID) and **timestamp** carried in every frame: a jump in frame ID or a gap in timestamps larger than $1.5\,T$ means frames were lost. Log both from day one.

### Worked example: buffer pool size

> [!CALCULATED] Absorbing a processing stall
> Camera at 60 fps, 5 MB frames. The average processing time keeps up, but the OS occasionally stalls the inspection thread for up to 250 ms.
> * Frames arriving during the stall: $0.25 \times 60 = 15$.
> * Add frames in flight (one being written by DMA, one being processed): 17.
> * Add 40 % safety margin → about 24 buffers.
> * Memory: $24 \times 5$ MB $= 120$ MB of host RAM.
>
> Recovery requires the processing to be *faster* than the frame rate on average; if processing takes 15 ms per frame against a 16.667 ms interval, the worker clears $16.667/15 = 1.111$ frames per frame interval, so the backlog of 15 frames shrinks by 0.111 frame per interval and drains in about $15/0.111 = 135$ intervals (2.25 s).

### Acquisition latency budget

> [!ASSUMPTION] Inputs
> Hardware trigger delay 5 µs; exposure 1 ms; readout 8.192 ms; 5.0135 MB frame over a link with 380 MB/s usable throughput (estimate); driver delivery 1 ms; processing 25 ms.

> [!CALCULATED] Latency vs throughput
> * Transmission duration: $5.0135 / 380 = 13.19$ ms. Because a streaming camera transmits while the sensor is read out, transmission ends about 13.19 ms after readout starts (the link is slower than the readout).
> * Latency: $0.005 + 1 + 13.19 + 1 + 25 \approx 40.2$ ms from trigger to result.
> * Conservative (store-and-forward camera, transmission starts after readout): $0.005 + 1 + 8.192 + 13.19 + 1 + 25 = 48.4$ ms.
> * Throughput with one processing thread: limited by the slowest stage, $1/25\ \text{ms} = 40$ fps. With two parallel workers the processing limit becomes 80 fps and the link (75.8 fps) becomes the bottleneck.
>
> A reject actuator located downstream must be placed at least $v \times 48.4$ ms after the camera (e.g. 72.6 mm at 1.5 m/s) plus actuator response time.

```widget
sim:bandwidth-pipeline
```

## Pipelining the chain

Because each stage uses different hardware — the pixel array, the ADCs, the link, the host CPU/GPU — they can work on different frames simultaneously, exactly like a CPU instruction pipeline. In steady state:

$$
f_{max} = \min\left( f_{sensor},\ \frac{R_{link}}{B_{frame}},\ \frac{N_{workers}}{t_{proc}},\ f_{trigger} \right)
$$

where $R_{link}$ is the usable link payload throughput in bytes/s, $B_{frame}$ the frame size in bytes including chunk data, and $N_{workers}$ the number of parallel processing pipelines.

> [!MODEL] Assumptions of the pipeline model
> Stages are independent and have constant duration; buffers between stages are large enough; no stage shares a resource with another (in reality the CPU decoding network packets also runs your algorithm, and memory bandwidth is shared). Treat the result as an upper bound and validate on hardware with sustained, worst-case-content tests.

```widget
sim:camera-sensor
```

## Line-scan note

Line-scan cameras apply the same model one row at a time: line rate (kHz) replaces frame rate, and the exposure per line must be shorter than the line period. The conveyor speed and line rate set the along-motion pixel size: $s_y = v / f_{line}$. With $v = 1$ m/s and $f_{line} = 20$ kHz each line represents 0.05 mm, matching a cross-web pixel size of 0.05 mm for square pixels. Line-scan systems are almost always encoder-triggered.

## Troubleshooting checklist

| Symptom | Likely cause | Check |
|---|---|---|
| Resulting fps lower than requested | Exposure too long; link-limited; pixel format too large | Read `ResultingFrameRate`; reduce exposure, ROI height or bit depth |
| Frame IDs skip | Host buffers exhausted or packet loss | Driver statistics, buffer count, CPU load, NIC/USB controller sharing |
| Part position varies frame-to-frame | Software trigger jitter, photo-eye jitter, debounce | Oscilloscope: trigger input vs exposure-active output |
| Images blurred along motion direction | Exposure too long | Compute $b_{px}$; shorten exposure, add strobe |
| Slanted vertical edges | Rolling shutter skew | Use global shutter or flash in global-reset mode |
| Every second trigger ignored | Trigger period shorter than $t_{exp} + t_{ro}$ (non-overlapped) or $t_{ro}$ | Camera overtrigger event counters |
| Latency grows over minutes | Processing slower than frame rate; queue filling | Monitor queue depth; switch to NewestOnly or add workers |
| fps drops when 2nd camera added | Shared USB host controller / GigE switch uplink | See [Camera Bandwidth Calculations](/learn/bandwidth) |

## Summary

* Throughput is set by the slowest stage of a pipelined chain; latency is the sum of all stages.
* $T = 1/f$; exposure is independent of the frame interval but cannot exceed it.
* Readout time is roughly rows × row time; vertical ROI raises the sensor-limited frame rate, horizontal ROI mostly reduces bandwidth.
* Overlapped global-shutter operation gives $f_{max} \approx 1/\max(t_{exp}, t_{ro})$; non-overlapped gives $1/(t_{exp}+t_{ro})$ — both simplified upper bounds.
* The achievable rate is the minimum of the sensor, link, processing and trigger limits; very often the link wins.
* Motion blur $b = v\,t_{exp}/s$; fix the blur budget first, then size the illumination.
* Hardware triggers give µs-level jitter, software triggers ms-level; jitter becomes position error $v\,\Delta t$.
* Charge binning gains more SNR than digital binning in read-noise-limited conditions; decimation gains none and aliases.
* Buffers absorb bursts, not sustained overload; detect drops with frame IDs and timestamps.

## Revision questions

1. What is the frame interval at 250 fps, and what is the maximum exposure in a non-overlapped mode if readout takes 3 ms?
2. Why does reducing the ROI height increase frame rate on most CMOS sensors while reducing the width often does not?
3. Derive the maximum frame rate for overlapped and non-overlapped global-shutter operation with $t_{exp} = 3$ ms and $t_{ro} = 9$ ms.
4. A conveyor moves at 2 m/s and the object-space pixel size is 0.1 mm. What exposure keeps blur below 0.5 px?
5. Why is a software trigger unsuitable for imaging fast-moving parts at a fixed position?
6. Compare the SNR improvement of 2 × 2 charge binning and 2 × 2 digital binning when read noise dominates.
7. Explain why adding buffers does not fix a processing chain that is slower than the frame rate on average.
8. Distinguish throughput and latency, and give one design change that improves one without improving the other.
9. How do frame IDs and timestamps help you diagnose dropped frames?
10. What is rolling-shutter skew and how does it differ from motion blur?
