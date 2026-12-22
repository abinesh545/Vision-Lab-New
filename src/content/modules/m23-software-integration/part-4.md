## Image acquisition: callbacks vs polling

| Model | How it works | Pros | Cons |
|---|---|---|---|
| **Polling / grab loop** | Your thread calls `RetrieveResult(timeoutMs)` / GenTL `EventGetData(NEW_BUFFER, timeout)` in a loop | You own the thread; easy timeouts, shutdown and back-pressure | One dedicated thread per stream; must not process inline at high fps |
| **Callback / event** | The SDK calls your function on *its* thread when a buffer completes | No extra thread; lowest latency | Runs on a foreign thread; blocking it stalls the SDK; exceptions must be caught; UI access forbidden |

Both are fine. What matters is that the acquisition thread or callback **hands off quickly** (to a queue) and never does heavy processing, disk I/O or UI work inline.

## Buffer ownership and the GenTL lifecycle

### Engineering dossier: acquisition buffers

| Aspect | Detail |
|---|---|
| What is it? | The host memory blocks into which frame data is written by DMA, and the rules for who may touch them when. |
| Why is it needed? | The device writes asynchronously. Using a buffer while it is being filled, or freeing it while the driver still owns it, corrupts images or crashes the process. |
| Physical / mathematical principle | Each buffer is in exactly one state: **announced** (known to the stream, owned by nobody), **queued** (input pool, owned by the producer/driver), **filled** (output queue, delivered to the consumer = your application), then **requeued** or **revoked**. |
| Internal operation | GenTL: `DSAnnounceBuffer` (or `DSAllocAndAnnounceBuffer`) → `DSQueueBuffer` → `DSStartAcquisition` → `EventGetData(EVENT_NEW_BUFFER)` hands you a filled buffer → process → `DSQueueBuffer` again. Shutdown: `DSStopAcquisition` → `DSFlushQueue(ACQ_QUEUE_ALL_DISCARD)` → `DSRevokeBuffer` → free memory. |
| Hardware involved | Host RAM pages locked for DMA, IOMMU/DMA engine of NIC/xHCI or frame grabber. |
| Algorithms / protocols | GenTL buffer queues, driver page locking, scatter-gather DMA. |
| Input representation | Buffer pointer + size (≥ payload size). |
| Output representation | Filled buffer + info: frame ID, timestamp, incomplete flag, pixel format, chunk data. |
| Interface to next component | Your processing pipeline; buffers must return to the input pool. |
| Key engineering parameters | Number of buffers, size, allocation (SDK vs user), alignment. |
| Selection & configuration | Pool size ≥ fps × worst-case processing latency + buffers in flight. |
| Common misconceptions | "The image is mine until I'm done." It is yours only until you requeue it **and** only if you don't free/revoke it while queued. A `Span` over the buffer becomes invalid after requeue. |
| Limitations | Locked memory is a finite OS resource; huge pools reduce available RAM. |
| Troubleshooting | Images showing parts of later frames → buffer requeued while still being read. Frame drops with "no free buffer" → pool too small or buffers never requeued (leak). |
| Industrial use | Every high-rate acquisition system; also frame grabbers (same concept, vendor API). |

> [!PRINCIPLE] The ownership rule
> A buffer has **one owner at a time**: the driver (queued), the application (delivered), or nobody (announced but idle). Every code path, including exceptions and shutdown, must hand a delivered buffer back exactly once.

### Pool sizing

$$
N_{buffers} \;\ge\; f_{fps}\cdot t_{worst} + N_{in\text{-}flight} + N_{margin}
$$

> [!EXAMPLE] Sizing a pool
> 100 fps, worst-case consumer stall 250 ms (GC, disk flush, antivirus), 3 buffers in transport/filling, margin 4.
> N ≥ 100 × 0.25 + 3 + 4 = 25 + 7 = **32 buffers**.
> Memory: 32 × 5,013,504 B (2448 × 2048 Mono8) = 160,432,128 B ≈ **160 MB** of locked memory.
> If the stall can last 2 s (writing to a slow disk), 200 buffers ≈ 1 GB. That is the signal to fix the stall (faster storage, asynchronous writer), not to grow the pool indefinitely.

## Threading model

Typical threads in a vision application:

1. **SDK/driver threads**: packet reception, heartbeat, event delivery. Not yours.
2. **Acquisition thread or callback**: receives buffers, stamps metadata, enqueues. Microseconds of work.
3. **Processing worker(s)**: algorithms, one or a few per camera, consuming from a bounded queue.
4. **Output threads**: saving images, sending results to the PLC, logging.
5. **UI thread**: displays the *latest* image at about 10–30 Hz, never every frame.

> [!WARNING] Never touch UI controls from the callback thread
> WinForms/WPF controls are bound to the UI thread. Use `Control.BeginInvoke` / `Dispatcher.BeginInvoke` / `SynchronizationContext.Post`, and post a *reference to the latest frame*, not one message per frame. A synchronous `Invoke` from the callback can deadlock if the UI thread is waiting for the camera to stop.

## Producer–consumer with bounded queues

A **producer–consumer** pipeline decouples the acquisition rate from processing jitter. The queue between them **must be bounded**. An unbounded queue turns a slow consumer into an ever-growing memory leak, followed by an out-of-memory crash hours later.

### Back-pressure and drop policies

When the queue is full the system must decide, explicitly:

| Policy | Behaviour | Use when |
|---|---|---|
| **Drop newest** | Reject the incoming frame, requeue its buffer immediately | Every queued frame must be processed in order; skipped frames are logged (inspection with result per part may require *stopping the line* instead) |
| **Drop oldest** | Discard the oldest queued frame, accept the new one | Live display, tracking: freshness matters more than completeness |
| **Block (wait)** | Producer waits for space | Only if the producer can wait: never inside an SDK callback, at most briefly in a grab loop (buffers then back up in the driver pool) |
| **Stop / alarm** | Signal the PLC, stop the line | Safety- or quality-critical: no part may pass uninspected |

> [!MISCONCEPTION] "We never drop frames, so we don't need a policy"
> Every finite system drops frames under some load. Without a policy, the *driver* drops them silently (no free buffers) and you only see gaps in frame IDs, if you check them at all. Decide where drops happen, count them, and report them.
