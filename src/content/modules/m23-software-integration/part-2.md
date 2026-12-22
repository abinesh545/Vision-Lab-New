## C# interop with native camera SDKs

### Engineering dossier: P/Invoke interop

| Aspect | Detail |
|---|---|
| What is it? | Platform Invoke: the .NET mechanism that calls exported C functions in native DLLs, marshalling arguments across the managed/native boundary. |
| Why is it needed? | Camera SDKs are written in C/C++ for performance and portability. .NET applications must cross into them. |
| Physical / mathematical principle | Managed objects can be **moved** by the garbage collector. Native code expects **stable addresses** and C memory layouts. Marshalling converts; pinning freezes addresses. |
| Internal operation | The runtime generates a stub: converts arguments (strings, structs, arrays), pins blittable buffers, switches GC mode to pre-emptive, calls the native function, converts results/errors back. |
| Hardware involved | None directly; costs appear as CPU time and memory copies. |
| Algorithms / protocols | `[DllImport]` / `[LibraryImport]` (source-generated, .NET 7+), `SafeHandle`, `GCHandle`, `fixed`, `Memory<T>.Pin()`, `Marshal.GetFunctionPointerForDelegate`, `[UnmanagedCallersOnly]`. |
| Input representation | Managed types (string, arrays, structs, delegates). |
| Output representation | Native pointers, handles, status codes. |
| Interface to next component | C ABI of the SDK DLL. |
| Key engineering parameters | Calling convention (Cdecl/StdCall), struct layout and packing, string encoding, blittability, handle lifetime, callback thread. |
| Selection & configuration | Prefer the vendor's managed wrapper. Write your own P/Invoke only for missing functions, and wrap every native handle in a `SafeHandle`. |
| Common misconceptions | "P/Invoke is slow." A call with blittable arguments costs tens of nanoseconds (ESTIMATE). It is the *copies* of image data and non-blittable marshalling (strings, arrays of structs) that cost. |
| Limitations | Exceptions cannot cross into native frames; native crashes take the process down; GC can collect delegates the native side still uses. |
| Troubleshooting | `AccessViolationException` / `ExecutionEngineException` in callbacks → collected delegate or freed buffer. `EntryPointNotFoundException` → name mangling or wrong bitness. `BadImageFormatException` → x86/x64 mismatch. |
| Industrial use | Every .NET vision application; also PLC/HMI software calling vendor DLLs. |

### Handles: use `SafeHandle`

Native SDKs return opaque handles (`void*`) for the system, device and stream. Wrapping them in `SafeHandle` guarantees release even when exceptions or thread aborts happen. It also prevents handle-recycling bugs, because the runtime ref-counts the handle during calls.

```csharp
// ILLUSTRATIVE: "VendorCam.dll" and its functions are placeholders, not a real SDK.
internal sealed class DeviceHandle : SafeHandleZeroOrMinusOneIsInvalid
{
    public DeviceHandle() : base(ownsHandle: true) { }
    protected override bool ReleaseHandle() => Native.VC_CloseDevice(handle) == 0;
}

internal static partial class Native
{
    [LibraryImport("VendorCam.dll", StringMarshalling = StringMarshalling.Utf8)]
    internal static partial int VC_OpenDevice(string serial, out DeviceHandle device);

    [LibraryImport("VendorCam.dll")]
    internal static partial int VC_CloseDevice(IntPtr device);

    [LibraryImport("VendorCam.dll", StringMarshalling = StringMarshalling.Utf8)]
    internal static partial int VC_SetFloat(DeviceHandle device, string feature, double value);
}
```

### Pinning: `fixed`, `GCHandle`, `Memory<T>`

When native code reads or writes a managed array, the array must not move.

| Technique | Scope | Use when |
|---|---|---|
| Blittable array argument | Duration of one call (pinned automatically) | Native code uses the buffer only during the call |
| `fixed (byte* p = array)` | One C# block | Short synchronous native work, `unsafe` code |
| `GCHandle.Alloc(array, GCHandleType.Pinned)` | Until `Free()` | Native code keeps the pointer **after** the call returns (e.g. announced acquisition buffers) |
| `memory.Pin()` → `MemoryHandle` | Until `Dispose()` | Same as above, with `Memory<T>`/`IMemoryOwner<T>` APIs |
| `GC.AllocateArray<T>(n, pinned: true)` (.NET 5+) | Array lifetime (Pinned Object Heap) | Long-lived pinned buffers without fragmenting the normal heap |
| `NativeMemory.Alloc` (.NET 6+) / SDK allocation | Until freed | Buffers that should never be in the GC heap at all |

> [!WARNING] Long-lived pins fragment the heap
> Pinning hundreds of large arrays in the normal heap for the lifetime of an acquisition hampers GC compaction. For acquisition pools, use the Pinned Object Heap (`GC.AllocateArray(..., pinned: true)`), native memory, or let the SDK allocate (`DSAllocAndAnnounceBuffer` in GenTL).

### Marshalling costs

* **Blittable types** (`int`, `double`, `IntPtr`, structs made only of these with `StructLayout(Sequential)`) are passed without conversion.
* **Strings** are converted (UTF-16 ↔ UTF-8/ANSI) and allocated on every call. That is fine for configuration and bad inside a per-frame loop.
* **Image data** should never be marshalled as `byte[]` *return values*. That allocates and copies megabytes per frame. Pass a pointer and wrap it in a `Span<byte>`, or copy once into a pooled array.

> [!CALCULATED] Copy cost of a 5 MP frame
> 2448 × 2048 Mono8 = 5,013,504 B. At an effective memcpy rate of ~10 GB/s (ESTIMATE, hardware-dependent) one copy takes about 0.5 ms. At 100 fps that is 50 ms of CPU per second (5 % of one core) per copy. Acceptable for one copy, wasteful for four.

### Unmanaged callbacks and delegate lifetime

SDKs report new frames by calling a function pointer from **their own thread**. With a delegate:

```csharp
// ILLUSTRATIVE pseudo-SDK
[UnmanagedFunctionPointer(CallingConvention.Cdecl)]
internal delegate void FrameCallback(IntPtr buffer, IntPtr userContext);

internal sealed class Grabber
{
    private readonly FrameCallback _callback;   // field keeps the delegate alive!

    public Grabber(DeviceHandle dev)
    {
        _callback = OnFrame;
        Native.VC_RegisterFrameCallback(dev, _callback, IntPtr.Zero);
    }

    private void OnFrame(IntPtr buffer, IntPtr ctx)
    {
        try { /* hand off quickly, never block */ }
        catch (Exception ex) { /* log — exceptions must not escape into native code */ }
    }
}
```

> [!MISCONCEPTION] "Passing a lambda directly is fine"
> `Native.VC_RegisterFrameCallback(dev, (b, c) => ..., IntPtr.Zero)` creates a delegate referenced only by the native side. The GC does not see native references, so the delegate can be **collected** while the camera still calls its thunk. The result is a random crash minutes later (in .NET Framework the `CallbackOnCollectedDelegate` MDA reports it). Store the delegate in a field for as long as the callback is registered, or use a static `[UnmanagedCallersOnly]` method with a `GCHandle` passed as user context.

### Python bindings

Python reaches the same native SDKs through `ctypes`/`cffi` (C ABI calls) or compiled bindings (`pybind11`, SWIG, Cython). Vendor packages such as **pypylon** wrap a specific SDK. **Harvesters** is a GenTL consumer that can load any vendor's `.cti` producer. Image buffers are exposed as NumPy arrays that may be views into acquisition buffers, so the same ownership rules apply. Good bindings release the GIL during blocking waits so other Python threads can run.
