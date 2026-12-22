## Device enumeration and discovery

### Engineering dossier: discovery and connection

| Aspect | Detail |
|---|---|
| What is it? | Finding the cameras that are reachable (enumeration/discovery), then opening one with a specific access level (connection). |
| Why is it needed? | The application must identify cameras reliably (by serial number or user ID, not list index) and gain exclusive control before configuring them. |
| Physical / mathematical principle | **USB**: the host *enumerates* every device on attach (reads its descriptors, assigns an address); USB3 Vision devices are recognised by their class/interface descriptors. **GigE**: the host *broadcasts* a GVCP `DISCOVERY_CMD` (UDP port 3956) and every device answers with a `DISCOVERY_ACK` holding its MAC, IP, model and serial. |
| Internal operation | GenTL: `TLOpen` → `TLUpdateInterfaceList` → per interface `IFUpdateDeviceList` → `IFOpenDevice(id, access)`. GigE then needs a control channel privilege (CCP) write and periodic heartbeats. |
| Hardware involved | NIC/switch (broadcast must reach the camera), USB host controller/hub. |
| Algorithms / protocols | USB enumeration, GVCP discovery, FORCEIP, DHCP/LLA (link-local 169.254.x.x) IP configuration, heartbeat. |
| Input representation | Interface list, device info (vendor, model, serial, user-defined name, IP/MAC, USB port path). |
| Output representation | An opened device handle with an access mode (exclusive/control/read-only). |
| Interface to next component | The device handle gives access to the node map (configuration) and the data streams. |
| Key engineering parameters | Discovery timeout, IP/subnet configuration, heartbeat timeout (GigE), access mode. |
| Selection & configuration | Use persistent IPs on dedicated NICs per camera group. Identify by serial or `DeviceUserID`. |
| Common misconceptions | "If ping fails the camera isn't there." Discovery uses broadcast and works across subnet mismatches; the SDK can then FORCEIP the camera into the right subnet. |
| Limitations | Broadcast does not cross routers; firewalls block GVCP/GVSP; one controlling application per GigE camera. |
| Troubleshooting | Camera visible but cannot open → another process holds control (viewer still open), or wrong subnet. Camera disappears after a debugger breakpoint → heartbeat timeout. |
| Industrial use | Every multi-camera system must map physical position ↔ serial ↔ software role robustly. |

> [!WARNING] Heartbeat and the debugger
> A GigE Vision device drops the controlling application if it gets no heartbeat within `GevHeartbeatTimeout` (often a few seconds by default). Pausing at a breakpoint stops the SDK's heartbeat thread, so the camera "disappears". Raise the timeout in debug builds only.

## Configuration with GenICam

### Engineering dossier: GenICam node map

| Aspect | Detail |
|---|---|
| What is it? | **GenApi**: every GenICam device provides an XML description file that maps human-readable features (`ExposureTime`, `PixelFormat`, `TriggerMode`) to registers. The SDK parses it into a **node map**. **SFNC** standardises feature names and meanings. |
| Why is it needed? | One generic API works for any compliant camera without per-model code. |
| Physical / mathematical principle | Feature nodes (Integer, Float, Enumeration, Boolean, Command, String, Register, Category) reference register nodes and each other; formulas (SwissKnife/Converter) compute values and limits. |
| Internal operation | Write `ExposureTime = 500.0` → node validates range/increment → converter turns µs into register units → port write (GVCP WRITEREG / USB3 Vision control) → cached values of dependent nodes invalidated. |
| Hardware involved | Camera register space and the control channel. |
| Algorithms / protocols | GenApi XML schema, SFNC, caching modes, polling for volatile nodes. |
| Input representation | Feature name + value. |
| Output representation | Register writes; updated min/max/access for dependent features. |
| Interface to next component | Camera firmware state machine. |
| Key engineering parameters | Access mode, min/max/increment, dependencies, `TLParamsLocked`. |
| Selection & configuration | Configure in dependency order (e.g. `PixelFormat`, `Width/Height`, `OffsetX/Y`; then `TriggerSelector` → `TriggerMode` → `TriggerSource`), then save to a user set. |
| Common misconceptions | "A feature that exists is always writable." Access depends on state: Width is read-only while streaming, ExposureTime may be NA while `ExposureAuto = Continuous`. |
| Limitations | Vendor-specific features outside SFNC; XML bugs; slow register round-trips if hundreds of features are set at start-up. |
| Troubleshooting | "Node not writable" → check `IsWritable`, stop acquisition, check `pIsLocked`/selector state. Values rounded → increments. |
| Industrial use | Universal: GigE Vision, USB3 Vision, CoaXPress and Camera Link HS cameras all use GenICam. |

### Access modes and dependencies

| Access mode | Meaning |
|---|---|
| RW | Readable and writable now |
| RO | Read-only (e.g. `DeviceTemperature`, Width during acquisition) |
| WO | Write-only (rare; commands) |
| NA | Not available *in the current state* (depends on other features) |
| NI | Not implemented on this device |

**Selectors** multiplex one feature over several instances: `TriggerSelector = FrameStart` then `TriggerMode = On` configures the frame-start trigger only. **`TLParamsLocked`** is set by the transport layer during acquisition. It makes payload-defining features (Width, Height, PixelFormat) read-only, because the announced buffers were sized for the old payload.

### User sets

Cameras store configurations in non-volatile **user sets**: `UserSetSelector = UserSet1`, `UserSetSave` (command), `UserSetLoad`, and `UserSetDefault` to choose which set loads at power-up. Production systems should either load a known user set at start-up *or* write every relevant feature explicitly, and log the effective values. Never rely on "whatever the camera had last time".

```csharp
// ILLUSTRATIVE: generic node-map API shape (similar in most GenICam SDKs)
nodeMap.GetEnum("UserSetSelector").Value = "UserSet1";
nodeMap.GetCommand("UserSetLoad").Execute();
nodeMap.GetEnum("PixelFormat").Value = "Mono8";
nodeMap.GetEnum("TriggerSelector").Value = "FrameStart";
nodeMap.GetEnum("TriggerMode").Value = "On";
nodeMap.GetEnum("TriggerSource").Value = "Line1";
nodeMap.GetFloat("ExposureTime").Value = 500.0;          // µs (SFNC unit)
long payload = nodeMap.GetInt("PayloadSize").Value;      // size buffers from this
```

> [!TIP] Size buffers from `PayloadSize`
> Do not compute buffer size as Width × Height × bytes per pixel yourself. Packed formats, chunk data and padding change it. Read `PayloadSize` (or the GenTL stream's payload size) after the final configuration.
