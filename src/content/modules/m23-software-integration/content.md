From C#, `camera.ExposureTime = 500` is one line. Behind it sit a managed wrapper, a P/Invoke boundary, a native C/C++ SDK, a GenTL producer, a kernel driver, a USB or Ethernet controller, the camera firmware and finally a register in the sensor. Frames travel the same path back, mostly through DMA and callbacks.

When an application drops frames, crashes in a callback, leaks 200 MB per minute or loses the camera after a breakpoint, the cause is almost always in one of these layers. This module takes them apart one at a time, then joins them into one end-to-end walk-through and a reference C# acquisition pipeline.

```widget
diagram:m23-acquisition-sequence
```

## The software stack layers

### Engineering dossier: the camera software stack

| Aspect | Detail |
|---|---|
| What is it? | The layered chain between application and sensor: application → managed wrapper → native SDK → transport layer (GenTL producer) → OS driver → bus controller → camera firmware → sensor. |
| Why is it needed? | Each layer hides one complexity: bus protocols, OS memory management, device feature description, language interop. |
| Physical / mathematical principle | Separation of concerns plus zero-copy data movement (DMA) for the high-bandwidth image path. Control traffic is small and synchronous; the data path is large and asynchronous. |
| Internal operation | Control: feature name → GenApi node → register address → bus transaction → firmware. Data: sensor → firmware packetiser → bus → host controller → DMA into host RAM → event → callback. |
| Hardware involved | Camera FPGA/SoC, PHY (USB 3 / Ethernet), cable, host controller (xHCI / NIC), PCIe, RAM, CPU. |
| Algorithms / protocols | GigE Vision (GVCP control, GVSP stream), USB3 Vision (control/event/stream on bulk endpoints), GenICam (GenApi, SFNC, GenTL). |
| Input representation | API calls (feature names, values), buffer pointers. |
| Output representation | Filled buffers with chunk data/metadata, events, error codes. |
| Interface to next component | Each layer exposes an API: C ABI (DLL exports), COM-like interfaces, .NET classes. |
| Key engineering parameters | Copies per frame, callback latency, buffer count, thread model, packet size, driver type. |
| Selection & configuration | Prefer the vendor SDK or a GenTL consumer with the vendor's optimised driver; use the filter driver for GigE; pin the managed side to as few copies as possible. |
| Common misconceptions | "The SDK copies the image to me." Usually the SDK hands you a pointer into a buffer *it* (or you) announced; ownership rules apply. |
| Limitations | Every layer adds latency and failure modes; managed code adds GC pauses. |
| Troubleshooting | Identify the layer: vendor viewer works? (driver/bus OK) → SDK sample works? (SDK OK) → your app fails? (your threading/buffers). |
| Industrial use | Every PC-based vision system, from single-camera inspection to multi-camera 3D cells. |

### Firmware

Camera firmware (on an FPGA plus a microcontroller or SoC) implements the device side: the register map, the GenICam XML file stored in device memory, the sensor control state machine (exposure, triggering, readout), the image pipeline (packing, sometimes debayering or LUTs), and the transport protocol (GVSP packetiser, USB3 Vision bulk streaming). Firmware updates can change features and fix streaming bugs. Record the firmware version in every test report.

### Drivers: kernel mode vs user mode

* **Kernel-mode drivers** run with full privileges inside the OS kernel. They program DMA, handle interrupts, and pin (lock) physical pages so the device can write into them. A bug crashes the whole machine (blue screen).
* **User-mode components** (the SDK DLLs, GenTL producer `.cti`) run in your process. A crash kills only your application.
* **USB**: Windows talks to USB 3 host controllers through the in-box xHCI driver. Camera SDKs use either the generic **WinUSB** driver (user-mode access to bulk endpoints through `winusb.dll`) or a vendor kernel driver tuned for streaming.
* **GigE**: the camera stream arrives as UDP packets (GVSP). Two options:
  * the **socket driver** uses the normal Windows network stack (Winsock). It is simple and universally compatible, but costs CPU per packet;
  * a **filter driver** (an NDIS lightweight filter installed on the NIC binding) recognises GVSP packets and copies their payload directly into the image buffers, bypassing the TCP/IP stack. That gives much lower CPU load and fewer dropped packets. Vendors ship their own (e.g. pylon GigE Vision filter driver, eBUS Universal Pro).

> [!TIP] Two vendors, two filter drivers
> Mixing cameras from two vendors on one NIC with two filter drivers installed can cause conflicts or one driver "stealing" packets. Use separate NICs, or one vendor-neutral GenTL stack.

### SDK, API, DLL, plugins, native libraries, wrappers

| Term | Meaning in a camera context |
|---|---|
| **SDK** | The whole kit: runtime DLLs, headers, .NET/Python wrappers, drivers, viewer, samples, docs. |
| **API** | The *contract*: functions/classes and their semantics (e.g. "callback must not block"). |
| **DLL** | A Windows binary exporting C functions (or C++ classes) loaded at runtime, e.g. `VendorCam.dll`. |
| **Native library** | Compiled C/C++ code (DLL on Windows, `.so` on Linux) running outside the .NET runtime. |
| **Plugin** | A module loaded dynamically by a host. In GenICam, a **GenTL producer** is a `.cti` file (a DLL with a defined C interface) found through the `GENICAM_GENTL64_PATH` environment variable. |
| **Managed wrapper** | A .NET assembly that calls the native library via P/Invoke or C++/CLI and presents classes, events and `IDisposable`. |
