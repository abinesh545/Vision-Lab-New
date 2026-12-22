## The operating-system driver stack

### Windows

| Layer | Component | Role |
|---|---|---|
| Host controller driver | `USBXHCI.SYS` | Talks to the xHCI hardware: rings, doorbells, events |
| Host controller extension | `UCX01000.SYS` (UCX) | Common USB host abstraction between controller drivers and hub driver |
| Hub driver | `USBHUB3.SYS` | Port management, enumeration, descriptor reading, power management |
| Client driver | `WinUSB.sys`, a vendor U3V driver, or `usbvideo.sys` for UVC | Owns the camera's interface; exposes I/O to user mode |
| User mode | WinUSB API / vendor DLL / GenTL producer (`.cti`) | The camera SDK's transport layer |

Microsoft documents this stack as "USB 3.0 driver stack architecture" ([Microsoft Learn](https://learn.microsoft.com/en-us/windows-hardware/drivers/usbcon/usb-3-0-driver-stack-architecture)).

### Linux

`xhci_hcd` (host controller driver) → `usbcore` (enumeration, URB handling, hub logic) → class or user-space access: `uvcvideo` for UVC cameras such as RealSense through V4L2, or **usbfs + libusb** for vendor/U3V cameras whose SDK runs in user space. On Linux the usbfs buffer limit (`usbcore.usbfs_memory_mb`, default 16 MB) often has to be raised for high-throughput cameras.

> [!WARNING] The usbfs memory limit
> Many USB3 Vision SDKs on Linux fail with "cannot allocate" or drop frames until `usbfs_memory_mb` is increased (e.g. to 1000). The fix is a kernel boot parameter or a write to `/sys/module/usbcore/parameters/usbfs_memory_mb`. Vendor installers often do this automatically.

## USB3 Vision: the camera protocol on top

USB3 Vision (U3V) is the A3 (formerly AIA) machine-vision standard released in 2013. It defines how a GenICam camera uses USB:

| U3V element | USB mechanism | Content |
|---|---|---|
| Device control | Bulk endpoint pair (in/out) | **GenCP** read/write register and memory commands; reads the XML |
| Events | Bulk/interrupt in endpoint | Asynchronous event messages (exposure end, I/O edges) |
| Streaming | Bulk in endpoint | Image blocks: **leader**, **payload**, **trailer** |
| Bootstrap registers | ABRM, SBRM, SIRM | Device info, manifest (XML location), stream interface configuration |

The **leader** carries block ID, pixel format, size, offset and timestamp. The **payload** is the raw pixel data, sent as large bulk transfers sized to the host's buffers. The **trailer** carries the valid payload size and status. Because U3V uses bulk transfers with hardware retry, there is **no packet-resend mechanism** like GigE Vision's: lost or corrupted packets are retried by the USB link.

## Where electrical signals are decoded: the full receive path

```widget
diagram:m18-usb-layer-stack
```

Follow one image line from a USB3 Vision camera to your code:

1. **Channel**: the camera's PHY drives de-emphasised 8b/10b symbols onto the SSTX pair. The wave propagates at ~0.65 c through the cable, losing high-frequency content.
2. **Host PHY, analogue**: the CTLE boosts the high frequencies; the CDR locks a sampling clock to the edges; comparators decide 0 or 1. **This is the point where the analogue voltage becomes a bit.**
3. **Host PHY, logical**: the deserialiser groups bits into 10-bit symbols, aligned by K28.5 commas. The 8b/10b decoder outputs bytes plus K/D flags and flags disparity or code errors. The descrambler (LFSR) restores the original bytes. For Gen 2, the steps are block alignment, 128b/132b header handling and descrambling.
4. **Link layer (in the xHC)**: recognises packet framing; checks the header CRC-16 and the DPP CRC-32; sends LGOOD or LBAD; manages credits and retries.
5. **Protocol layer (in the xHC)**: matches the data packet to a device slot and endpoint, handles bursts, ACK/NRDY/ERDY.
6. **DMA into host RAM**: the xHC writes the payload bytes into the buffer referenced by the current TRB and posts a transfer event.
7. **Kernel drivers**: the xHCI driver processes the event and completes the request (URB / IRP) up through the hub/UCX layers to the client driver (WinUSB, U3V, UVC).
8. **SDK / GenTL**: parses the U3V leader/payload/trailer, assembles a complete image buffer, attaches metadata (block ID, timestamp) and queues it to the "output queue".
9. **Application**: `GetBuffer()` / callback returns a pointer to memory the controller filled by DMA. If the SDK is zero-copy, no CPU has touched the pixels yet.

> [!MODEL] Where the steps live
> Steps 2–6 are **hardware** in the host controller chip. Steps 7–9 are **software**. The boundary is host RAM. Software never sees symbols, disparity or CRCs, only completed buffers and error codes.

### Engineering dossier: USB3 Vision link

| Aspect | Detail |
|---|---|
| What is it? | GenICam-compliant camera transport over USB 3 bulk endpoints |
| Why is it needed? | Plug-and-play, standard SDK interoperability across vendors, ~400 MB/s on one cable |
| Physical / mathematical principle | 5 Gbit/s SuperSpeed, 8b/10b, link-level retry |
| Internal operation | GenCP control on bulk; leader/payload/trailer on a bulk streaming endpoint |
| Hardware involved | Camera USB device controller, cable, xHC, host RAM |
| Algorithms / protocols | USB 3.x, GenCP, GenApi, SFNC, PFNC, GenTL |
| Input representation | Camera frame buffer contents |
| Output representation | Image buffers in host RAM with metadata |
| Interface to next component | GenTL consumer (vendor SDK, HALCON, OpenCV via vendor SDK) |
| Key engineering parameters | Throughput (~350–420 MB/s), cable length (≈3–5 m passive, longer active/optical), power (4.5 W default VBUS) |
| Selection & configuration | Dedicated controller per camera; set `DeviceLinkThroughputLimit` for multi-camera; enough host buffers |
| Common misconceptions | "Any USB port is fine". Front-panel ports, hubs and shared controllers frequently fail at full rate |
| Limitations | Short passive cables; no native multi-camera synchronisation over the bus (use I/O); weak plain-Micro-B retention |
| Troubleshooting | Check negotiated speed, controller type, usbfs limit, cable/port swaps, `DeviceTemperature` |
| Industrial use | Compact inspection cells, lab metrology, OEM machines with the PC close to the camera |
