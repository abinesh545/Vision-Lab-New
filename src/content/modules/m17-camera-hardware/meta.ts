import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learn';

const meta: ModuleMeta = {
  id: 'm17',
  number: 17,
  slug: 'camera-hardware',
  title: 'Industrial Camera Internal Hardware',
  summary:
    'Inside an industrial camera: sensor and on-chip ADC, FPGA/SoC/ASIC, DDR frame buffer, flash, firmware and GenICam register map, clocks and PLLs, opto-isolated trigger and strobe I/O, I²C/SPI, MIPI CSI-2 ports and lanes, USB/Ethernet controllers and PHYs, power and thermal design — with an Intel RealSense D4 case study.',
  domain: 'interfaces',
  difficulty: 'intermediate',
  estimatedMinutes: 100,
  prerequisites: ['m06', 'm07', 'm15'],
  related: ['m09', 'm11', 'm14', 'm18', 'm19', 'm20', 'm23'],
  keyFormulas: [
    { label: 'MIPI payload rate', latex: String.raw`R = W \cdot H \cdot b \cdot f_{fps}`, calcId: 'mipi-lane-bandwidth' },
    { label: 'Per-lane rate', latex: String.raw`r_{lane} = \frac{R\,(1+o)}{N_{lanes}}` },
    { label: 'PLL output frequency', latex: String.raw`f_{out} = f_{ref}\,\frac{N}{M\,P}` },
    { label: 'Buffer burst duration', latex: String.raw`t_{burst} = \frac{N_{buf}}{f_{sensor} - f_{link}}` },
  ],
  calculators: ['mipi-lane-bandwidth', 'camera-bandwidth', 'raw-image-size'],
  simulations: ['camera-sensor', 'bandwidth-pipeline'],
  quiz,
  flashcards,
  exercises,
  references: [
    {
      title: 'Intel RealSense D400 Series Product Family Datasheet, doc. 337029-017',
      url: 'https://www.realsenseai.com/wp-content/uploads/2023/10/Intel-RealSense-D400-Series-Datasheet-September-2023.pdf',
      source: 'Intel / RealSense',
      note: '§3.3.1 Vision Processor D4 features; Tables 3-1, 3-15, 3-20; §4.5–4.7',
    },
    {
      title: 'Keselman, Woodfill, Grunnet-Jepsen, Bhowmik — Intel RealSense Stereoscopic Depth Cameras (CVPRW 2017)',
      url: 'https://arxiv.org/abs/1705.05548',
      source: 'arXiv / Intel',
    },
    {
      title: 'Best-Known Methods for Tuning Intel RealSense D400 Depth Cameras (webinar slides)',
      url: 'https://www.realsenseai.com/wp-content/uploads/2020/03/BKM-For-Tuning-D435-and-D415-Cameras-Webinar_Rev3.pdf',
      source: 'Intel / RealSense',
    },
    { title: 'MIPI CSI-2 specification overview', url: 'https://www.mipi.org/specifications/csi-2', source: 'MIPI Alliance' },
    { title: 'MIPI D-PHY specification overview', url: 'https://www.mipi.org/specifications/d-phy', source: 'MIPI Alliance' },
    { title: 'GenICam standard (GenApi, SFNC, GenTL, PFNC)', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' },
  ],
  tags: ['camera hardware', 'fpga', 'soc', 'asic', 'frame buffer', 'flash', 'firmware', 'pll', 'trigger', 'strobe', 'i2c', 'spi', 'mipi csi-2', 'd-phy', 'c-phy', 'phy', 'poe', 'thermal', 'realsense', 'vision processor d4'],
};

export default meta;
