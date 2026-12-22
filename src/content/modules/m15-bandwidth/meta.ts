import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learn';

const meta: ModuleMeta = {
  id: 'm15',
  number: 15,
  slug: 'bandwidth',
  title: 'Camera Bandwidth Calculations',
  summary:
    'Camera data rate, line coding and protocol overhead, nominal vs usable throughput for USB, GigE, MIPI, Camera Link and CoaXPress, multi-camera topologies, bottlenecks and headroom.',
  domain: 'data',
  difficulty: 'intermediate',
  estimatedMinutes: 90,
  prerequisites: ['m13', 'm14'],
  related: ['m16', 'm18', 'm19', 'm17', 'm23'],
  keyFormulas: [
    { label: 'Camera data rate', latex: String.raw`R = W \cdot H \cdot \text{bpp} \cdot f_{fps}`, calcId: 'camera-bandwidth' },
    { label: 'Bits to bytes per second', latex: String.raw`R_{B/s} = R_{bit/s} / 8` },
    { label: 'Line-coding efficiency', latex: String.raw`\eta_{8b/10b} = 0.8,\quad \eta_{128b/132b} = 0.9697` },
    { label: 'GigE Vision packet efficiency', latex: String.raw`\eta = \frac{\text{MTU} - 36}{\text{MTU} + 38}` },
    { label: 'Multi-camera total', latex: String.raw`R_{tot} = \sum_i W_i H_i\, \text{bpp}_i\, f_i`, calcId: 'multi-camera-bandwidth' },
    { label: 'MIPI D-PHY aggregate', latex: String.raw`R = N_{lanes} \times r_{lane}`, calcId: 'mipi-lane-bandwidth' },
    { label: 'Utilisation', latex: String.raw`U = R_{camera} / R_{usable} \le 0.7\text{–}0.8` },
  ],
  calculators: ['camera-bandwidth', 'multi-camera-bandwidth', 'mipi-lane-bandwidth', 'raw-image-size', 'fps-interval'],
  simulations: ['bandwidth-pipeline', 'usb-signal'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'USB Data Performance Language Usage Guidelines (2024)', url: 'https://www.usb.org/sites/default/files/usb_data_performance_language_usage_guidelines_jan_2024_0.pdf', source: 'USB-IF' },
    { title: 'USB 3.2 Specification Language Usage Guidelines', url: 'https://www.usb.org/sites/default/files/USB_3_2_Language_Product_and_Packaging_Guidelines_FINAL.pdf', source: 'USB-IF' },
    { title: 'IEEE P802.3bz 2.5G/5GBASE-T Task Force', url: 'https://www.ieee802.org/3/bz/', source: 'IEEE 802.3' },
    { title: 'A3 Vision standards (GigE Vision, USB3 Vision, Camera Link, CoaXPress)', url: 'https://www.automate.org/vision/vision-standards/vision-standards', source: 'A3' },
    { title: 'CoaXPress glossary entry', url: 'https://www.automate.org/glossary/coaxpress', source: 'A3' },
    { title: 'A look at MIPI’s two new PHY versions (C-PHY v2.0, D-PHY v2.5)', url: 'https://www.mipi.org/blog/a-look-at-mipis-two-new-phy-versions', source: 'MIPI Alliance' },
    { title: 'Choosing the right camera bus (Camera Link rates)', url: 'https://ni.com/white-paper/5386/en', source: 'NI' },
    { title: 'Coaxlink Quad CXP-12 frame grabber', url: 'https://www.euresys.com/en/products/frame-grabber/coaxlink-quad-cxp-12/', source: 'Euresys' },
  ],
  tags: ['bandwidth', 'throughput', 'USB3 Vision', 'GigE Vision', 'CoaXPress', 'Camera Link', 'MIPI CSI-2', '8b/10b', 'oversubscription', 'headroom', 'PCIe'],
};

export default meta;
