## Reference C# acquisition pipeline

The example below shows a robust shape for a single-camera pipeline using `System.Threading.Channels`. The camera API (`ICamera`, `NativeFrame`) is a **placeholder** for whatever your vendor SDK provides. The structure is the point: quick hand-off, bounded channel, explicit drop policy, ownership returned on every path, frame-ID gap detection, clean shutdown.

> [!NOTE] Illustrative code
> `ICamera`, `NativeFrame` and their members are invented for teaching. They are not a real SDK. Map them onto your vendor's equivalents (grab result, buffer, requeue/release).

```csharp
using System.Buffers;
using System.Threading.Channels;

// ---- Placeholder SDK surface (ILLUSTRATIVE) -------------------------------
public interface ICamera : IDisposable
{
    event Action<NativeFrame> FrameReady;      // raised on an SDK thread
    void StartAcquisition();
    void StopAcquisition();
}
public readonly record struct NativeFrame(
    IntPtr Data, int Length, int Width, int Height,
    ulong FrameId, ulong TimestampNs, bool Incomplete,
    Action Requeue);                            // hands the buffer back to the driver

// ---- Managed frame that owns a pooled copy --------------------------------
public sealed class Frame : IDisposable
{
    public byte[] Pixels { get; }
    public int Length { get; }
    public int Width { get; }
    public int Height { get; }
    public ulong FrameId { get; }
    public ulong TimestampNs { get; }
    public Frame(byte[] pixels, int length, int w, int h, ulong id, ulong ts)
        => (Pixels, Length, Width, Height, FrameId, TimestampNs) = (pixels, length, w, h, id, ts);
    public ReadOnlySpan<byte> Span => Pixels.AsSpan(0, Length);
    public void Dispose() => ArrayPool<byte>.Shared.Return(Pixels);
}

public sealed class AcquisitionPipeline : IAsyncDisposable
{
    private readonly ICamera _camera;
    private readonly Channel<Frame> _channel;
    private readonly CancellationTokenSource _cts = new();
    private readonly Task _consumer;
    private ulong _lastId;
    private long _dropped, _incomplete, _gaps;

    public AcquisitionPipeline(ICamera camera, int capacity, Func<Frame, CancellationToken, ValueTask> process)
    {
        _camera = camera;
        _channel = Channel.CreateBounded<Frame>(new BoundedChannelOptions(capacity)
        {
            SingleWriter = true,                   // only the SDK callback writes
            SingleReader = true,
            FullMode = BoundedChannelFullMode.Wait // we never wait: TryWrite + explicit drop
        });
        _camera.FrameReady += OnFrameReady;
        _consumer = Task.Run(() => ConsumeAsync(process, _cts.Token));
    }

    // Runs on the SDK's thread: must be fast, must not throw, must not block.
    private void OnFrameReady(NativeFrame nf)
    {
        try
        {
            if (_lastId != 0 && nf.FrameId > _lastId + 1)    // (ID resets/wrap handled elsewhere)
                Interlocked.Add(ref _gaps, (long)(nf.FrameId - _lastId - 1));
            _lastId = nf.FrameId;

            if (nf.Incomplete) { Interlocked.Increment(ref _incomplete); return; }

            byte[] buf = ArrayPool<byte>.Shared.Rent(nf.Length);
            unsafe { new ReadOnlySpan<byte>((void*)nf.Data, nf.Length).CopyTo(buf); }
            var frame = new Frame(buf, nf.Length, nf.Width, nf.Height, nf.FrameId, nf.TimestampNs);

            if (!_channel.Writer.TryWrite(frame))   // queue full → policy: drop newest
            {
                frame.Dispose();
                Interlocked.Increment(ref _dropped);
            }
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Frame callback failed");     // never let it escape into native code
        }
        finally
        {
            nf.Requeue();                              // native buffer back to the driver, always
        }
    }

    private async Task ConsumeAsync(Func<Frame, CancellationToken, ValueTask> process, CancellationToken ct)
    {
        await foreach (Frame f in _channel.Reader.ReadAllAsync(ct))
        {
            using (f)                                  // returns the pooled array on every path
            {
                try { await process(f, ct); }
                catch (Exception ex) when (ex is not OperationCanceledException)
                { Log.Error(ex, "Processing failed for frame {Id}", f.FrameId); }
            }
        }
    }

    public void Start() => _camera.StartAcquisition();

    public (long dropped, long incomplete, long gaps) Stats =>
        (Interlocked.Read(ref _dropped), Interlocked.Read(ref _incomplete), Interlocked.Read(ref _gaps));

    public async ValueTask DisposeAsync()
    {
        _camera.StopAcquisition();                     // 1. no new callbacks
        _camera.FrameReady -= OnFrameReady;
        _channel.Writer.TryComplete();                 // 2. let the consumer drain
        try { await _consumer.WaitAsync(TimeSpan.FromSeconds(5)); }
        catch (TimeoutException) { _cts.Cancel(); }    // 3. force stop if stuck
        while (_channel.Reader.TryRead(out var f)) f.Dispose();
        _camera.Dispose();                             // 4. revoke buffers, close device
    }
}
```

### Why this shape

* **One copy, then immediate requeue.** The native buffer goes back to the driver within microseconds, so the driver pool stays small. The pooled managed copy can be held as long as processing needs. (Zero-copy alternative: keep the native buffer and requeue after processing. It saves the copy but needs a larger native pool and stricter discipline.)
* **`TryWrite` instead of `WriteAsync`.** The callback never blocks the SDK thread. The drop policy is explicit and counted.
* **`using (f)`** returns the pooled array even when processing throws.
* **Frame-ID gap counting** detects drops that happened *before* your code (in the camera or transport): this is the most important health metric.
* **Ordered shutdown**: stop acquisition → unsubscribe → complete the channel → drain → dispose the camera (which flushes and revokes buffers). Disposing in the wrong order is a classic source of shutdown crashes.

> [!TIP] Bounded channel capacity
> The channel capacity is the *managed* pool: frames waiting for processing. Size it like the buffer pool (fps × tolerated stall) and remember each entry holds a full frame copy (≈ 5 MB for 5 MP Mono8).

```widget
calc:camera-bandwidth
```
