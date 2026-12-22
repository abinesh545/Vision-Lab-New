import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learn';

const meta: ModuleMeta = {
  id: 'm18',
  number: 18,
  slug: 'usb',
  title: 'USB Hardware & Communication',
  summary:
    'USB from copper to camera SDK: connectors and pinouts (incl. Type-C CC/orientation and PD), USB-IF naming, differential signalling, equalisation, CDR, NRZI/bit stuffing, 8b/10b and 128b/132b, scrambling, packets and CRCs, xHCI and DMA, driver stacks, USB3 Vision — and exactly where the signal is decoded.',
  domain: 'interfaces',
  difficulty: 'intermediate',
  estimatedMinutes: 110,
  prerequisites: ['m15', 'm17'],
  related: ['m19', 'm23', 'm11', 'm14'],
  keyFormulas: [
    { label: '8b/10b payload ceiling', latex: String.raw`R_{B/s} = \frac{5\times10^{9} \cdot 8/10}{8} = 500\ \text{MB/s}` },
    { label: '128b/132b payload ceiling', latex: String.raw`R_{B/s} = \frac{10\times10^{9}\cdot 128/132}{8} \approx 1212\ \text{MB/s}` },
    { label: 'Electron drift velocity', latex: String.raw`v_d = \frac{I}{n q A}` },
    { label: 'Signal velocity in a cable', latex: String.raw`v = \frac{c}{\sqrt{\varepsilon_{r,\mathrm{eff}}}}` },
    { label: 'Camera data rate', latex: String.raw`R = W\,H\,\text{bpp}\,f_{fps}`, calcId: 'camera-bandwidth' },
  ],
  calculators: ['camera-bandwidth', 'multi-camera-bandwidth'],
  simulations: ['usb-signal', 'bandwidth-pipeline'],
  quiz,
  flashcards,
  exercises,
  references: [
    {
      title: 'USB Data Performance Language Usage Guidelines (Jan 2024)',
      url: 'https://www.usb.org/sites/default/files/usb_data_performance_language_usage_guidelines_jan_2024_0.pdf',
      source: 'USB-IF',
    },
    {
      title: 'USB 3.2 Specification Language Usage Guidelines',
      url: 'https://www.usb.org/sites/default/files/USB_3_2_Language_Product_and_Packaging_Guidelines_FINAL.pdf',
      source: 'USB-IF',
    },
    { title: 'USB document library (USB 2.0, USB 3.2, Type-C, PD specifications)', url: 'https://www.usb.org/documents', source: 'USB-IF' },
    {
      title: 'eXtensible Host Controller Interface (xHCI) specification',
      url: 'https://www.intel.com/content/www/us/en/products/docs/io/universal-serial-bus/extensible-host-controler-interface-usb-xhci.html',
      source: 'Intel',
    },
    {
      title: 'USB 3.0 driver stack architecture (Windows)',
      url: 'https://learn.microsoft.com/en-us/windows-hardware/drivers/usbcon/usb-3-0-driver-stack-architecture',
      source: 'Microsoft',
    },
    { title: 'USB3 Vision standard', url: 'https://www.automate.org/vision/vision-standards/vision-standards-usb3-vision', source: 'A3' },
    {
      title: 'Intel RealSense D400 Series Datasheet 337029-017 (USB 3 Micro-B pin list, §3.7.6)',
      url: 'https://www.realsenseai.com/wp-content/uploads/2023/10/Intel-RealSense-D400-Series-Datasheet-September-2023.pdf',
      source: 'Intel / RealSense',
    },
  ],
  tags: ['usb', 'usb 2.0', 'usb 3', 'superspeed', 'type-c', 'power delivery', 'nrzi', 'bit stuffing', '8b/10b', '128b/132b', 'scrambling', 'crc', 'xhci', 'dma', 'winusb', 'libusb', 'usb3 vision', 'phy', 'cdr', 'equalization'],
};

export default meta;
