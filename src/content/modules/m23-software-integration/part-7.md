## Troubleshooting

| Symptom | Probable layer | Likely cause | Check / fix |
|---|---|---|---|
| Camera listed but "access denied" on open | Discovery / connection | Another app (viewer) holds control | Close viewer; check access mode |
| Camera found in viewer, not in app | Driver / environment | App is x86 vs x64 SDK; `GENICAM_GENTL64_PATH` missing; different producer | Check bitness and environment |
| Camera disappears while debugging | GigE heartbeat | Breakpoint halts heartbeat | Raise `GevHeartbeatTimeout` in debug |
| Random crash after minutes, in native code | Interop | Collected callback delegate; buffer freed while queued | Keep delegate in a field; audit ownership |
| Memory grows steadily | Application | Unbounded queue; `Bitmap`/`Mat` not disposed; buffers not returned | Bounded channel; `using`; counters for pool usage |
| Frame ID gaps but no incomplete frames | Camera/driver pool | No free buffers when frame arrived | Requeue faster; bigger pool; check consumer stalls |
| Many incomplete frames (GigE) | Network | No jumbo frames, NIC receive buffers small, switch congestion, no filter driver | MTU 9000 (if supported end-to-end), receive buffers ↑, inter-packet delay, filter driver |
| USB camera at low fps / drops | USB | Shared host controller, USB 2 fallback, long passive cable | Dedicated controller, check link speed, active/certified cable |
| UI freezes during acquisition | Threading | Processing or `Invoke` on UI thread | Offload to workers; `BeginInvoke` latest frame only |
| "Node not writable" for Width | GenICam | `TLParamsLocked` during acquisition | Stop acquisition, change, re-announce buffers |

More interface-level faults are covered in [Module 25](/learn/case-studies).

## Industrial use

* **Inline inspection**: one or several cameras, hardware-triggered, a bounded processing queue per camera, results to a PLC within a fixed time budget.
* **Multi-camera 3D cells**: synchronised triggering (hardware line or PTP action commands), per-camera pipelines joined by frame ID/timestamp.
* **Traceability systems**: every image stored with metadata. The writer thread has its own bounded queue, separate from the inspection path, so a slow disk never stalls inspection.
* **Python research setups**: same SDKs through pypylon/Harvesters for prototyping, then port to C#/C++ production code with the same buffer discipline.

## Summary

* The stack is: C# → managed wrapper → P/Invoke → native SDK → GenTL producer → OS driver (WinUSB/xHCI or NIC + filter driver) → bus → camera firmware → sensor. Control is small and synchronous; data is large, asynchronous and DMA-based.
* Use `SafeHandle` for native handles, pin buffers that native code keeps (Pinned Object Heap, `GCHandle`, `Memory<T>.Pin`), avoid marshalling image data, and **keep callback delegates alive** in fields.
* Discovery: USB enumeration vs GigE GVCP broadcast (UDP 3956); identify cameras by serial; mind the GigE heartbeat.
* GenICam: node map with access modes (RW/RO/WO/NA/NI), selectors, dependencies, `TLParamsLocked`; persist configuration in user sets; size buffers from `PayloadSize`.
* GenTL buffer lifecycle: announce → queue → filled → deliver → requeue; flush and revoke on shutdown. One owner at a time.
* Pool size ≥ fps × worst-case latency + in-flight + margin. Use **bounded** queues with an explicit drop policy and count drops, incomplete frames and frame-ID gaps.
* Callbacks run on SDK threads: be fast, never throw, never block, never touch UI directly.

## Revision questions

1. List every layer a frame crosses from the sensor to a C# processing method, and say where the pixel data is copied.
2. What is the difference between a GigE socket driver and a filter driver?
3. Why must an unmanaged callback delegate be stored in a field? What symptom appears if it is not?
4. When do you need `GCHandle.Alloc(..., Pinned)` rather than a `fixed` block?
5. Describe the GenTL buffer states and the functions that move a buffer between them.
6. Size a buffer pool for 60 fps with a worst-case stall of 400 ms and 3 buffers in flight.
7. Compare callback and polling acquisition. Which thread runs each?
8. What does `TLParamsLocked` do and why?
9. Name four drop policies and when each is appropriate.
10. Which diagnostics would you log to tell network packet loss apart from an application that does not requeue buffers?
