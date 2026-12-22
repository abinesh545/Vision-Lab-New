import type { GraphLayer, GraphNode } from './types';

/**
 * The photon-to-PLC data journey. GRAPH_NODES is ordered: index 0 is the
 * physical object, the last node is the PLC/robot/gantry. SIDE_NODES are
 * auxiliary blocks (illumination, firmware/GenICam) attached to journey nodes.
 */
export const GRAPH_NODES: GraphNode[] = [
  {
    id: 'object',
    label: 'Physical object',
    layer: 'physical',
    description:
      'The part being inspected. Its geometry, surface finish (specular vs diffuse), colour and transparency decide how incident light is reflected, scattered, absorbed or transmitted. Contrast in the final image is created here, not in software.',
    input: 'Incident illumination (spectrum, angle, polarisation)',
    output: 'Spatially varying reflectance / scattering of light',
    moduleId: 'm01',
    failureModes: [
      'Specular glare hides features (shiny metal, glossy plastic)',
      'Low material contrast at the chosen wavelength',
      'Part presented out of position or tilted (perspective error)',
      'Vibration / motion during exposure',
    ],
  },
  {
    id: 'reflected-light',
    label: 'Reflected light',
    layer: 'physical',
    description:
      'Photons leaving the object towards the camera. Their spectrum, direction and intensity carry the information the sensor will record. Ambient light adds an uncontrolled component that varies over time.',
    input: 'Illumination photons interacting with the surface',
    output: 'Photon flux (W/m² or photons/s), ~400–1000 nm for Si sensors',
    moduleId: 'm01',
    failureModes: ['Ambient light / sunlight contamination', 'Flicker from mains-powered lamps (100/120 Hz)', 'Insufficient irradiance for short exposures'],
  },
  {
    id: 'lens',
    label: 'Lens',
    layer: 'physical',
    description:
      'Forms a real image of the object on the sensor plane. Focal length and working distance set magnification and field of view; the f-number sets light throughput, depth of field and the diffraction limit. Distortion, vignetting and MTF roll-off are introduced here.',
    input: 'Diverging photon bundles from each object point',
    output: 'Optical image (irradiance distribution) on the sensor plane',
    moduleId: 'm03',
    failureModes: [
      'Defocus or insufficient depth of field',
      'Image circle smaller than sensor diagonal (vignetting)',
      'Lens resolution (MTF) below sensor Nyquist',
      'Mount / flange distance mismatch (C vs CS)',
    ],
  },
  {
    id: 'sensor',
    label: 'Image sensor',
    layer: 'electrical',
    description:
      'A 2-D array of pixels (CMOS or CCD) with microlenses and, for colour cameras, a colour filter array. Global shutter sensors expose all rows simultaneously; rolling shutter sensors expose rows sequentially, which skews moving objects. Pixel size, full-well capacity and read noise set dynamic range.',
    input: 'Optical image (photons per pixel area)',
    output: 'Per-pixel photo-generated charge',
    moduleId: 'm06',
    failureModes: ['Rolling-shutter skew on moving parts', 'Hot pixels / dark current at high temperature', 'Saturation (blooming) at bright regions'],
  },
  {
    id: 'photodiode',
    label: 'Photodiode',
    layer: 'electrical',
    description:
      'Each pixel’s photodiode converts photons to electrons with a wavelength-dependent quantum efficiency (QE). Electrons accumulate in a potential well during exposure up to the full-well capacity. Photon shot noise (√N) is fundamental and cannot be removed by electronics.',
    input: 'Photons, ~400–1000 nm (QE-weighted)',
    output: 'Electrons in potential well (0 … full well, e.g. 10 ke⁻)',
    moduleId: 'm06',
    failureModes: ['Full-well saturation', 'Low QE in NIR for standard sensors', 'Dark current roughly doubling every ~6–8 °C'],
  },
  {
    id: 'analog-signal',
    label: 'Analog signal',
    layer: 'electrical',
    description:
      'Charge is converted to a voltage at the floating diffusion (conversion gain, µV/e⁻), buffered by the pixel source follower and amplified by programmable analog gain. Correlated double sampling removes reset (kTC) noise. Read noise and fixed-pattern noise are added in this stage.',
    input: 'Electrons in potential well',
    output: 'Pixel voltage (mV) after analog gain',
    moduleId: 'm07',
    failureModes: ['High analog gain amplifies noise and reduces dynamic range', 'Column fixed-pattern noise', 'Power-supply ripple coupling into the signal'],
  },
  {
    id: 'adc',
    label: 'ADC',
    layer: 'digital',
    description:
      'Column-parallel ADCs quantise the voltage into an N-bit digital number (8, 10, 12 or 14 bit). Quantisation adds noise of LSB/√12; a black-level offset keeps the noise floor above code 0. Higher bit depth often reduces the maximum frame rate.',
    input: 'Pixel voltage (mV)',
    output: 'Digital number (DN), e.g. 0–4095 for 12-bit',
    moduleId: 'm07',
    failureModes: ['Black level clipping (offset too low)', 'Bit depth too low for scene dynamic range', 'Missing codes / DNL artefacts'],
  },
  {
    id: 'raw-data',
    label: 'RAW pixel data',
    layer: 'digital',
    description:
      'The unprocessed mosaic of digital numbers, one value per pixel. For colour sensors each value belongs to a single CFA colour (e.g. BayerRG). It is packed into a pixel format such as Mono8, Mono12p or BayerRG12p for transport.',
    input: 'Digital numbers per pixel',
    output: 'RAW Bayer/mono frame in a PFNC pixel format (e.g. BayerRG12p)',
    moduleId: 'm08',
    failureModes: ['Wrong Bayer phase after ROI offset / flip', 'Packed vs unpacked format mismatch on host', 'Unexpected bit alignment (MSB vs LSB)'],
  },
  {
    id: 'isp',
    label: 'ISP',
    layer: 'hardware',
    description:
      'The image signal processor (FPGA or ASIC in the camera, or software on the host) applies defect-pixel correction, flat-field correction, white balance, demosaicing, colour-correction matrix, gamma and optional sharpening/compression. Each step changes the data and several are irreversible.',
    input: 'RAW Bayer/mono frame',
    output: 'Processed image, e.g. RGB8, YCbCr422_8 or Mono8',
    moduleId: 'm09',
    failureModes: ['Demosaicing artefacts (zipper, false colour)', 'Wrong white balance / CCM', 'Gamma or sharpening applied to measurement data'],
  },
  {
    id: 'frame-buffer',
    label: 'Frame buffer',
    layer: 'hardware',
    description:
      'On-camera DDR memory stores complete frames between acquisition and transmission. It decouples the sensor readout rate from the link rate and absorbs short bursts, but it is finite: if the link is persistently slower than acquisition, frames are dropped.',
    input: 'Processed or RAW frames at sensor rate',
    output: 'Frames queued for transmission at link rate',
    moduleId: 'm17',
    failureModes: ['Buffer overflow when acquisition rate > link rate', 'Latency growth in burst mode', 'Frame-discarded counters increasing'],
  },
  {
    id: 'comm-controller',
    label: 'Communication controller',
    layer: 'protocol',
    description:
      'The camera-side interface controller (USB3 device controller, GigE MAC with GVSP engine, CoaXPress or Camera Link transmitter) splits frames into protocol packets or bulk transfers and adds headers (leader/trailer, block ID, timestamp).',
    input: 'Frames from frame buffer',
    output: 'Protocol packets: USB3 Vision bulk transfers, GVSP packets, CXP stream packets',
    moduleId: 'm17',
    failureModes: ['Packet size exceeds network MTU', 'Bandwidth limit (DeviceLinkThroughputLimit) set too low', 'Firmware bug in streaming engine'],
  },
  {
    id: 'phy',
    label: 'PHY',
    layer: 'electrical',
    description:
      'The physical-layer transceiver serialises bits, applies line coding (8b/10b, 128b/132b, PAM-n) and drives differential signals onto the cable. It also performs link training and negotiates the link speed (e.g. USB 5 Gbps SuperSpeed vs 480 Mbps High-Speed, 1/2.5/5/10GBASE-T).',
    input: 'Protocol packets (bytes)',
    output: 'Encoded differential serial signal on copper/fibre',
    moduleId: 'm18',
    failureModes: ['Link trains at lower speed (USB 2.0 fallback, 100 Mbps Ethernet)', 'Excessive bit error rate', 'ESD / EMI damage'],
  },
  {
    id: 'cable',
    label: 'USB / Ethernet cable',
    layer: 'electrical',
    description:
      'The transmission medium. Cable length, shielding, connector quality and impedance control determine signal integrity. USB 3 passive copper is practically limited to ~3–5 m; Cat5e/Cat6 GigE supports 100 m; active optical cables extend both.',
    input: 'Differential serial signal at transmitter',
    output: 'Attenuated, jittered signal at receiver',
    moduleId: 'm18',
    failureModes: ['Excessive length / passive extenders', 'Poor shielding near drives and welders', 'Unscrewed connectors or worn drag-chain cables', 'Ground loops'],
  },
  {
    id: 'host-phy',
    label: 'Host PHY',
    layer: 'electrical',
    description:
      'The receiver on the PC side (USB host port or NIC PHY) recovers clock and data, equalises the channel and decodes the line code. Errors detected here (CRC, symbol errors) become retries or dropped packets further up.',
    input: 'Attenuated serial signal',
    output: 'Recovered bit stream / frames with CRC status',
    moduleId: 'm19',
    failureModes: ['Front-panel USB ports with poor internal cabling', 'Shared hub / root port', 'NIC auto-negotiation failure'],
  },
  {
    id: 'host-controller',
    label: 'Host controller',
    layer: 'hardware',
    description:
      'The xHCI USB host controller or Ethernet NIC MAC. It schedules transfers, validates packets and places payloads in receive descriptors. Controller chipset quality and how many ports share it strongly affect sustained throughput.',
    input: 'Decoded packets',
    output: 'Payload in controller receive queues / descriptors',
    moduleId: 'm19',
    failureModes: ['Several cameras sharing one controller', 'NIC receive descriptors too few', 'Power saving / interrupt moderation misconfigured'],
  },
  {
    id: 'dma',
    label: 'DMA',
    layer: 'hardware',
    description:
      'Direct memory access engines move payload from the controller to host RAM over PCIe without CPU copying. The driver pre-posts buffers; when none are available, incoming data must be discarded.',
    input: 'Payload in controller queues',
    output: 'Bytes written into pre-allocated RAM buffers',
    moduleId: 'm11',
    failureModes: ['PCIe lane starvation (e.g. 10GigE NIC in an x1 slot)', 'No free buffer posted → data discarded', 'Chipset / IOMMU bottlenecks'],
  },
  {
    id: 'ram',
    label: 'RAM',
    layer: 'hardware',
    description:
      'Host memory holds the acquisition buffer ring. Each buffer stores one frame in a contiguous, often page-locked region with a defined stride. RAM bandwidth and cache behaviour influence how fast later stages can touch the pixels.',
    input: 'DMA writes',
    output: 'Complete frame buffers (width × height × bytes/pixel + padding)',
    moduleId: 'm11',
    failureModes: ['Too few buffers in the ring', 'Memory paging under pressure', 'Stride / row padding ignored by application'],
  },
  {
    id: 'driver',
    label: 'Device driver',
    layer: 'driver',
    description:
      'Kernel-mode code (USB3 Vision driver, GigE Vision filter/performance driver, frame-grabber driver) that manages endpoints or sockets, reassembles packets into frames, requests resends of missing GVSP packets and signals buffer completion.',
    input: 'Raw packet payloads in RAM',
    output: 'Completed / incomplete frame buffers with status and block ID',
    moduleId: 'm23',
    failureModes: ['Wrong or generic driver bound to the device', 'Filter driver not bound to the NIC', 'OS socket buffer too small → packet loss'],
  },
  {
    id: 'sdk',
    label: 'SDK',
    layer: 'sdk',
    description:
      'The vendor or open GenICam-based SDK (GenTL producer + consumer) enumerates devices, parses the GenICam XML node map, sets features (ExposureTime, PixelFormat, TriggerMode) and exposes a buffer queue/callback API. It translates protocol details into a uniform programming model.',
    input: 'Completed buffers + GenICam register access',
    output: 'Image objects with metadata (timestamp, frame ID, chunk data)',
    moduleId: 'm23',
    failureModes: ['Features locked while streaming (TLParamsLocked)', 'GenTL producer version mismatch', 'Callbacks blocked by slow user code'],
  },
  {
    id: 'application',
    label: 'Application',
    layer: 'application',
    description:
      'User software that configures the camera, retrieves images and hands them to processing. It owns threading, buffer re-queuing, error handling and reconnect logic. Holding buffers too long starves the acquisition ring.',
    input: 'Image objects from the SDK',
    output: 'Images in application memory (e.g. cv::Mat / NumPy array)',
    moduleId: 'm23',
    failureModes: ['Processing inside the acquisition callback', 'Buffers not re-queued', 'No reconnect handling after device loss'],
  },
  {
    id: 'image-processing',
    label: 'Image processing',
    layer: 'application',
    description:
      'Algorithms such as filtering, thresholding, blob analysis, edge detection, pattern matching, sub-pixel measurement or deep-learning inference extract features from pixels. Calibration maps pixels to world units and corrects lens distortion.',
    input: 'Image arrays (pixels)',
    output: 'Features: edges, contours, positions (px or mm)',
    moduleId: 'm24',
    failureModes: ['Thresholds sensitive to lighting drift', 'Missing calibration / distortion correction', 'Processing time exceeding cycle time'],
  },
  {
    id: 'measurement',
    label: 'Measurement result',
    layer: 'application',
    description:
      'Features are converted into decisions and values: dimensions in mm with uncertainty, pass/fail, positions and orientations. A measurement is only meaningful together with its uncertainty budget and repeatability (e.g. Gauge R&R).',
    input: 'Image features in pixel or world coordinates',
    output: 'Numeric result + uncertainty, OK/NOK decision, pose',
    moduleId: 'm24',
    failureModes: ['Uncertainty larger than the tolerance allows', 'Temperature / mechanical drift of calibration', 'Unit or coordinate-frame mix-ups'],
  },
  {
    id: 'plc',
    label: 'PLC / Robot / Gantry',
    layer: 'application',
    description:
      'Automation equipment consumes results over industrial Ethernet (PROFINET, EtherNet/IP, Modbus TCP) or digital I/O, then rejects parts, corrects robot paths or moves axes. Latency and determinism of the whole chain must fit the machine cycle.',
    input: 'Result telegram / digital I/O',
    output: 'Machine action (reject, pick, move)',
    moduleId: 'm25',
    failureModes: ['Result arrives after the reject window', 'Camera and robot frames not hand-eye calibrated', 'Handshake / data-consistency errors on the fieldbus'],
  },
];

/** Side nodes shown next to the journey (not part of the ordered main path). */
export const SIDE_NODES: (GraphNode & { attachTo: string })[] = [
  {
    id: 'illumination',
    attachTo: 'reflected-light',
    label: 'Illumination',
    layer: 'physical',
    description:
      'Engineered light sources (ring, bar, dome, coaxial, backlight, line light) with controlled wavelength, angle and timing. Strobing synchronised with the exposure freezes motion and overpowers ambient light. Most vision problems are solved — or created — here.',
    input: 'Electrical power + strobe trigger',
    output: 'Controlled photon flux at a chosen wavelength and geometry',
    moduleId: 'm02',
    failureModes: ['Wrong geometry creates glare or shadows', 'LED ageing / temperature drift reduces intensity', 'Strobe not overlapping the exposure window'],
  },
  {
    id: 'firmware-genicam',
    attachTo: 'comm-controller',
    label: 'Firmware & GenICam',
    layer: 'firmware',
    description:
      'Camera firmware controls the sensor, ISP and streaming engine and exposes features as registers described by a GenICam XML file using SFNC names. The GenTL producer/SDK reads this XML to build the node map; firmware versions change available features and fix streaming bugs.',
    input: 'Register reads/writes via GenCP (USB3 Vision) or GVCP (GigE Vision)',
    output: 'Sensor/ISP/streaming configuration and device events',
    moduleId: 'm17',
    failureModes: ['Outdated firmware with known streaming bugs', 'User set not loaded at power-up (UserSetDefault)', 'Vendor-specific feature names outside SFNC'],
  },
];

/**
 * Section anchors (H2 slugs) inside each node's module, so "Open technical
 * explanation" lands on the relevant chapter section. Verified by data.test.ts.
 */
const SECTION_ANCHORS: Record<string, string> = {
  object: 'the-role-of-illumination-in-machine-vision',
  'reflected-light': 'interaction-of-light-with-matter',
  lens: 'thin-lens-and-thick-lens-models',
  sensor: 'the-physical-journey-from-photon-to-signal',
  photodiode: 'the-photodiode-and-the-pinned-photodiode',
  'analog-signal': 'analog-vs-digital-signals',
  adc: 'reference-voltage-sampling-and-quantisation',
  'raw-data': 'raw-bayer-representation-in-memory',
  isp: 'the-canonical-isp-pipeline-and-why-order-matters',
  'frame-buffer': 'memory-ddr-frame-buffer-and-flash',
  'comm-controller': 'interface-controllers-usb-3-device-controller-ethernet-mac-and-phy',
  phy: 'phy-serdes-clock-recovery-and-equalisation',
  cable: 'electrical-layer-what-actually-moves-in-the-wire',
  'host-phy': 'ethernet-physical-layer-1000base-t',
  'host-controller': 'the-nic-and-the-host',
  dma: 'from-sensor-to-byte-buffer',
  ram: 'stride-row-alignment-and-padding',
  driver: 'the-software-stack-layers',
  sdk: 'c-interop-with-native-camera-sdks',
  application: 'producerconsumer-with-bounded-queues',
  'image-processing': 'filtering',
  measurement: 'pixel-to-world-conversion',
  plc: 'case-2-conveyor-based-object-measurement',
  illumination: 'the-geometry-of-lighting',
  'firmware-genicam': 'camera-firmware-and-the-genicam-register-map',
};
for (const n of [...GRAPH_NODES, ...SIDE_NODES]) n.section ??= SECTION_ANCHORS[n.id];

export const ALL_GRAPH_NODES: GraphNode[] = [...GRAPH_NODES, ...SIDE_NODES];

export const GRAPH_LAYERS: { id: GraphLayer; label: string; description: string }[] = [
  { id: 'physical', label: 'Physical / optical', description: 'Photons, surfaces, lenses' },
  { id: 'electrical', label: 'Electrical', description: 'Charge, voltage, serial signals, cables' },
  { id: 'digital', label: 'Digital data', description: 'Quantised pixel values' },
  { id: 'hardware', label: 'Hardware logic', description: 'FPGA/ASIC, controllers, DMA, memory' },
  { id: 'firmware', label: 'Firmware', description: 'Embedded control, GenICam register map' },
  { id: 'protocol', label: 'Protocol', description: 'USB3 Vision, GigE Vision, CoaXPress packets' },
  { id: 'driver', label: 'OS driver', description: 'Kernel-mode transport' },
  { id: 'sdk', label: 'SDK', description: 'GenTL, node map, buffer API' },
  { id: 'application', label: 'Application', description: 'User code, algorithms, automation' },
];

/** Layered debugging mental model: debug bottom-up, verify each boundary. */
export interface DebugLayer {
  id: string;
  layer: string;
  symptoms: string[];
  checks: string[];
  tools: string[];
  moduleId: string;
}

export const DEBUG_LAYERS: DebugLayer[] = [
  {
    id: 'physical',
    layer: 'Physical — lighting & optics',
    symptoms: ['Low contrast, glare, shadows', 'Blur, soft edges', 'Brightness varies with time of day'],
    checks: ['Image a test target in live view', 'Focus at working distance, f-number, depth of field', 'Exposure vs motion blur; strobe timing; ambient shielding'],
    tools: ['Vendor viewer live view + histogram', 'Focus / sharpness metric', 'Test charts (USAF 1951, Siemens star, grey card)'],
    moduleId: 'm02',
  },
  {
    id: 'electrical',
    layer: 'Electrical — power, signal integrity, cable',
    symptoms: ['Camera disconnects randomly', 'Link drops when a motor starts', 'Works on the desk, fails in the machine'],
    checks: ['Power budget (PoE class / USB VBUS current)', 'Cable length, type, shielding, strain relief', 'Grounding; separation from VFD/servo cables'],
    tools: ['Swap with a known-good short certified cable', 'Multimeter / oscilloscope on supply', 'PoE switch port power report'],
    moduleId: 'm17',
  },
  {
    id: 'link',
    layer: 'Link / protocol — enumeration, packet loss, resend',
    symptoms: ['Device not found', 'USB at 480 Mbps instead of 5 Gbps', 'Missing packets, resend requests, incomplete frames'],
    checks: ['Negotiated speed (USB SuperSpeed? NIC 1/10 Gbps?)', 'MTU / jumbo frames vs GevSCPSPacketSize', 'Inter-packet delay (GevSCPD), resend and packet-loss statistics'],
    tools: ['USBTreeView / USBView (Windows), `lsusb -t` (Linux)', 'Wireshark with GVCP/GVSP dissector', 'NIC statistics (`ethtool -S`, adapter properties)'],
    moduleId: 'm19',
  },
  {
    id: 'driver',
    layer: 'OS driver',
    symptoms: ['Works in vendor tool, not in your code', 'High kernel CPU load', 'Lost frames only under system load'],
    checks: ['Which driver is bound to the device / NIC', 'Filter / performance driver enabled', 'Receive buffers, interrupt moderation, power saving'],
    tools: ['Device Manager, `lsmod`, `dmesg`', 'Vendor IP configurator / driver installer', 'Resource Monitor, `top`'],
    moduleId: 'm23',
  },
  {
    id: 'sdk',
    layer: 'SDK / GenICam configuration',
    symptoms: ['Wrong pixel format or ROI', 'Features fail to set (access denied / locked)', 'Unexpected frame rate'],
    checks: ['Dump node map (PixelFormat, Width/Height/OffsetX/Y, AcquisitionFrameRate, TriggerMode)', 'Read ResultingFrameRate / DeviceLinkThroughputLimit', 'Load a known user set; diff against saved feature file'],
    tools: ['Vendor viewer feature tree', 'GenICam feature-file export', 'SDK / GenTL logging'],
    moduleId: 'm23',
  },
  {
    id: 'application',
    layer: 'Application — threading & buffers',
    symptoms: ['Frames lost only when processing is enabled', 'Latency grows over time', 'Memory usage keeps increasing'],
    checks: ['Acquisition thread separated from processing', 'Buffer count and timely re-queue', 'Camera frame ID / timestamps vs received frames'],
    tools: ['Frame ID & timestamp (chunk data) logging', 'Profiler (perf, VTune, Visual Studio)', 'Queue depth metrics'],
    moduleId: 'm23',
  },
  {
    id: 'algorithm',
    layer: 'Algorithm',
    symptoms: ['Measurements drift or scatter', 'False rejects', 'Cycle time too slow'],
    checks: ['Repeatability on a static part (σ)', 'Calibration validity; sub-pixel method', 'Processing time per step'],
    tools: ['Saved image sets for regression', 'Gauge R&R study', 'Timing instrumentation'],
    moduleId: 'm24',
  },
  {
    id: 'integration',
    layer: 'Integration — PLC timing',
    symptoms: ['Wrong part rejected', 'Result arrives too late', 'Sporadic handshake errors'],
    checks: ['Trigger-to-result latency vs conveyor travel', 'Encoder / trigger counter vs image count', 'Fieldbus data consistency & handshake'],
    tools: ['PLC trace; oscilloscope on trigger & result I/O', 'Camera trigger counters and timestamps', 'Fieldbus analyser'],
    moduleId: 'm25',
  },
];
