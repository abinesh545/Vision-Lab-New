## The complete path from C# to hardware and back

This walk-through follows one configuration write and one frame through every layer. Timings are order-of-magnitude **estimates** for a typical PC and camera, to show where time goes.

> [!ESTIMATE] Timings in this section
> They vary widely with hardware, OS, driver and SDK. Measure your own system with timestamps at each stage.

### Control path: setting the exposure

| # | Layer | What happens | Order of time |
|---|---|---|---|
| 1 | C# application | `camera.Parameters["ExposureTime"].SetValue(500.0)` | ns |
| 2 | Managed wrapper | Looks up the node, validates type, calls a native export | < 1 µs |
| 3 | P/Invoke stub | Marshals the string name (UTF-16 → UTF-8), switches GC mode, calls native code | ~0.1–1 µs |
| 4 | Native SDK / GenApi | Node checks access (RW?), range and increment; converter maps µs → register units; dependent nodes invalidated | µs |
| 5 | GenTL producer / port | `GCWritePort(address, data)` | µs |
| 6 | OS driver | **GigE**: UDP packet with GVCP `WRITEREG_CMD` to port 3956 through the NIC. **USB3 Vision**: a control command transfer on the bulk control endpoint via xHCI | 10–100 µs |
| 7 | Bus | Packet/transfer travels over cable and switch/hub | µs |
| 8 | Camera firmware | Parses the command, writes the register, applies it (often at the next frame boundary), sends an ACK | 10 µs – 1 ms |
| 9 | Back up the stack | ACK → driver → SDK returns success → wrapper returns | 0.1–1 ms total round trip |

That is why setting 200 features one by one at start-up can take a noticeable fraction of a second, and why changing exposure per frame needs a camera-side mechanism (sequencer, sequence sets) rather than host writes.

### Data path: one frame

| # | Layer | What happens |
|---|---|---|
| 1 | Application (earlier) | Announced N buffers and queued them; acquisition started. Buffer *addresses* are known to the driver; pages are **locked** in RAM. |
| 2 | Camera | Trigger (hardware line or software) → sensor exposure → readout → ADC → FPGA (packing, optional LUT) → frame buffer in camera RAM. |
| 3 | Camera transport | **GigE**: frame is split into GVSP packets (leader, payload packets of e.g. ~8 kB with jumbo frames, trailer), each with block ID + packet ID. **USB3 Vision**: leader, payload and trailer transfers on the bulk stream endpoint. |
| 4 | Bus | Packets cross cable/switch (GigE) or hub (USB). Bandwidth sharing and inter-packet delay matter here. |
| 5 | Host controller | NIC receives Ethernet frames into its ring buffers; xHCI receives bulk data into transfer buffers. |
| 6 | Driver | **GigE filter driver**: recognises GVSP, copies payload directly to the right offset of the announced buffer, tracks missing packet IDs and requests **resends**. **USB**: transfers are set up so data lands (DMA) directly in, or is copied into, the announced buffer. |
| 7 | Completion | When the trailer arrives (or a timeout expires) the driver marks the buffer complete (or **incomplete**), stores frame ID/timestamp, and moves it to the output queue. |
| 8 | SDK event | GenTL signals `EVENT_NEW_BUFFER`. The SDK's event thread wakes up. |
| 9 | Callback / grab | The SDK calls your callback on its thread, or your grab loop's `RetrieveResult` returns. |
| 10 | Managed view | Wrapper exposes the buffer: pointer + metadata, maybe a `Span`, `Mat` or `Bitmap` view *without* copying. |
| 11 | Application | Copies or wraps; enqueues into a bounded channel; returns from the callback. |
| 12 | Processing | Worker thread runs algorithms; results go to PLC/DB/UI. |
| 13 | Requeue | The native buffer is returned (`DSQueueBuffer` / `result.Release()`) and is ready for a future frame. |

> [!PRINCIPLE] Where the copies are
> In a well-built GigE path with a filter driver, the pixel data is written to host memory **once** by the driver. Everything above it passes pointers. Each extra copy (into `byte[]`, into a `Bitmap`, into a `Mat`) costs memory bandwidth and latency. Count them deliberately.

## Error handling

| Error | What it means | Handling |
|---|---|---|
| **Timeout** (no frame within T) | No trigger, trigger too slow, camera stopped, cable fault | Distinguish expected idle (waiting for parts) from fault; use a watchdog relative to the trigger source |
| **Incomplete frame** | Packets/transfers lost and not recovered by resends | Never measure on it. Count, requeue, alarm if rate exceeds threshold |
| **Buffer underrun / no free buffer** | Application not returning buffers fast enough | Bigger pool short-term; fix consumer latency long-term |
| **Device lost / removed** | Cable unplugged, power loss, heartbeat timeout, USB reset | Register for device-removal events; tear down cleanly; reconnect loop by serial number; reload configuration/user set; resume |
| **Feature write fails** | Access mode NA/RO, out of range, locked during acquisition | Check access first; stop acquisition for locked params; log the effective value |
| **Native exception / crash** | Wrong buffer/handle lifetime, collected delegate | Code review of ownership; stress tests with reconnects |

> [!TIP] Reconnect is a feature, not an exception path
> Industrial cameras get unplugged, power-cycled and reflashed. Design an explicit state machine (Disconnected → Connecting → Configuring → Acquiring → Faulted) with a reconnect loop, and test it by pulling cables during a soak test.

## Hardware diagnostics

Most GenICam cameras and SDKs expose counters worth logging periodically (feature names vary; SFNC names shown where standard):

| Diagnostic | Where | What it reveals |
|---|---|---|
| Frame ID / block ID gaps | Buffer info | Frames lost anywhere upstream |
| Device timestamp (`Timestamp`, `TimestampLatch`) | Chunk data / buffer info | Real exposure timing, jitter, sync between cameras (with PTP) |
| Packet resend requests / resent packets / lost packets | Stream statistics (SDK) | GigE network quality, NIC settings, switch congestion |
| Incomplete buffer count | Stream statistics | Transport problems |
| Trigger overrun / frame-trigger-missed events | Camera events/counters | Triggers arriving faster than the camera can expose + read out |
| `DeviceTemperature` | Node map | Thermal stress, enclosure ventilation, drift |
| Link speed (USB SuperSpeed vs High-Speed; Ethernet 1G vs 100M) | Device/interface info | Bad cable/port negotiated lower speed |
