import { g } from './helpers';

const H = 'Camera hardware';
const U = 'USB';
const E = 'Ethernet & GigE Vision';
const X = 'Other interfaces';

export const INTERFACE_TERMS = [
  g('FPGA', 'Field-programmable gate array; reconfigurable logic in most industrial cameras that implements sensor control, ISP and streaming.', 'm17', H, ['field-programmable gate array']),
  g('Frame buffer', 'On-camera memory storing complete frames between acquisition and transmission.', 'm17', H, ['camera memory']),
  g('Opto-isolated input', 'Digital input separated galvanically by an optocoupler, protecting the camera from ground differences and noise.', 'm17', H, ['opto-coupler', 'Line']),
  g('GPIO', 'General-purpose input/output lines used for triggers, strobes and status signals.', 'm17', H, ['digital I/O']),
  g('User set', 'Stored camera configuration that can be loaded at start-up (UserSetSelector, UserSetLoad, UserSetDefault).', 'm17', H, ['UserSet']),
  g('Chunk data', 'Metadata (timestamp, frame ID, exposure, counters) appended to each image payload.', 'm17', H, ['ChunkModeActive']),
  g('Line debouncer', 'Filter that ignores input transitions shorter than a configured time to suppress contact bounce and noise.', 'm17', H, ['LineDebouncerTime']),
  g('USB 3.2 Gen 1', 'USB SuperSpeed at 5 Gbit/s with 8b/10b coding; practical camera throughput about 350–400 MB/s.', 'm18', U, ['USB 3.0', 'SuperSpeed', 'USB3 Gen1']),
  g('USB 2.0 High-Speed', '480 Mbit/s USB mode; practical throughput ~35–40 MB/s. A USB 3 camera falling back to it indicates a link problem.', 'm18', U, ['High-Speed', 'USB2']),
  g('USB3 Vision', 'AIA machine-vision standard over USB 3 using GenCP for control and bulk endpoints for streaming, with GenICam description.', 'm18', U, ['U3V']),
  g('Enumeration', 'Process by which the USB host detects a device, reads its descriptors, assigns an address and loads a driver.', 'm18', U),
  g('Bulk transfer', 'USB transfer type with guaranteed delivery and error retry but no guaranteed latency; used for USB3 Vision streaming.', 'm18', U),
  g('Endpoint', 'Addressable data source/sink on a USB device; USB3 Vision uses separate control, event and streaming endpoints.', 'm18', U),
  g('xHCI', 'eXtensible Host Controller Interface, the standard USB 3 host controller architecture.', 'm18', U, ['USB host controller']),
  g('VBUS', 'USB power supply line, 5 V; current limits (900 mA for USB 3 ports) constrain bus-powered cameras.', 'm18', U),
  g('Active optical cable', 'Cable converting electrical signals to optical for long distances (tens of metres) while keeping standard connectors.', 'm18', U, ['AOC']),
  g('GigE Vision', 'AIA standard for camera control (GVCP) and streaming (GVSP) over UDP/IP Ethernet, with GenICam device description.', 'm19', E, ['GEV']),
  g('GVCP', 'GigE Vision Control Protocol over UDP port 3956 for discovery, register access and resend requests.', 'm19', E, ['GigE Vision Control Protocol']),
  g('GVSP', 'GigE Vision Streaming Protocol carrying image data as UDP packets with leader, payload and trailer.', 'm19', E, ['GigE Vision Streaming Protocol']),
  g('Jumbo frame', 'Ethernet frame with MTU above 1500 bytes (typically 9000), reducing per-packet overhead and CPU load.', 'm19', E),
  g('MTU', 'Maximum Transmission Unit: largest payload an Ethernet frame may carry on the link.', 'm19', E, ['Maximum Transmission Unit']),
  g('Packet size', 'GigE Vision stream packet size (GevSCPSPacketSize); must not exceed the path MTU.', 'm19', E, ['GevSCPSPacketSize']),
  g('Inter-packet delay', 'Delay inserted between stream packets (GevSCPD) to limit bandwidth and reduce switch congestion.', 'm19', E, ['GevSCPD', 'IPD']),
  g('Packet resend', 'GigE Vision mechanism where the host requests retransmission of missing packets from the camera’s buffer.', 'm19', E, ['resend request']),
  g('Power over Ethernet', 'Supplying DC power over the Ethernet cable (IEEE 802.3af/at/bt).', 'm19', E, ['PoE']),
  g('Filter driver', 'Network driver that intercepts GVSP packets below the OS IP stack, reducing CPU load and packet loss.', 'm19', E, ['performance driver']),
  g('Precision Time Protocol', 'IEEE 1588 clock synchronisation over Ethernet, enabling synchronised timestamps and scheduled triggers across cameras.', 'm19', E, ['PTP', 'IEEE 1588']),
  g('10GigE', '10 Gbit/s Ethernet (10GBASE-T, SFP+), ~1.1 GB/s usable for GigE Vision cameras.', 'm19', E, ['10GBASE-T']),
  g('NIC', 'Network interface card that connects a host to Ethernet.', 'm19', E, ['network interface card']),
  g('GenICam', 'Generic Interface for Cameras: standard (XML device description, SFNC, GenTL) giving uniform access to camera features.', 'm19', X),
  g('SFNC', 'GenICam Standard Features Naming Convention defining names like ExposureTime, Gain, PixelFormat, TriggerMode.', 'm19', X, ['Standard Features Naming Convention']),
  g('GenTL', 'GenICam Transport Layer: a C API implemented by producers (.cti files) for device discovery and image acquisition.', 'm23', X, ['GenICam Transport Layer', 'CTI']),
  g('CoaXPress', 'High-speed camera interface over coaxial cable (CXP-6, CXP-12) with power, triggers and up to ~12.5 Gbit/s per link.', 'm19', X, ['CXP']),
  g('Camera Link', 'Frame-grabber based parallel/serial interface (Base, Medium, Full, 80-bit) with deterministic latency.', 'm19', X, ['CL']),
  g('MIPI CSI-2', 'Mobile Industry Processor Interface Camera Serial Interface 2, used with embedded processors over short distances.', 'm19', X, ['CSI-2', 'MIPI']),
  g('D-PHY', 'MIPI physical layer with clock lane and 1–4 data lanes; used by CSI-2.', 'm19', X),
  g('Frame grabber', 'PCIe card that receives camera data (Camera Link, CXP) and writes it to host memory via DMA, often with on-board processing.', 'm19', X),
];
