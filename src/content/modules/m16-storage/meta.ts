import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learn';

const meta: ModuleMeta = {
  id: 'm16',
  number: 16,
  slug: 'storage',
  title: 'Image Recording & Storage Calculations',
  summary:
    'From bytes per image to terabytes per month: duty cycle, compression, metadata, retention, recording time, sustained disk write speed (HDD, SATA, NVMe, SLC cache), endurance, RAID and ring-buffer retention.',
  domain: 'data',
  difficulty: 'intermediate',
  estimatedMinutes: 70,
  prerequisites: ['m13', 'm15'],
  related: ['m12', 'm14', 'm23', 'm25'],
  keyFormulas: [
    { label: 'Recording data rate', latex: String.raw`R = N_c \cdot S \cdot f`, calcId: 'disk-write-throughput' },
    { label: 'Required capacity', latex: String.raw`C = R \cdot t \cdot d \cdot \frac{1}{\text{CR}} \cdot (1 + o)`, calcId: 'storage-capacity' },
    { label: 'Recording time', latex: String.raw`t_{rec} = \frac{C_{avail}}{R \cdot d / \text{CR}}`, calcId: 'recording-time' },
    { label: 'Number of images', latex: String.raw`N_{img} = N_c \cdot f \cdot t \cdot d` },
    { label: 'RAID 6 usable capacity', latex: String.raw`C_{RAID6} = (N - 2) \cdot D` },
    { label: 'TB to TiB', latex: String.raw`\text{TiB} = \text{TB} \times 10^{12} / 2^{40} = 0.9095\,\text{TB}` },
  ],
  calculators: ['storage-capacity', 'recording-time', 'disk-write-throughput', 'raw-image-size', 'compression-ratio'],
  simulations: ['bandwidth-pipeline'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'NIST — Prefixes for binary multiples (IEC 80000-13)', url: 'https://physics.nist.gov/cuu/Units/binary.html', source: 'NIST' },
    { title: 'NVM Express base specification', url: 'https://nvmexpress.org/specifications/', source: 'NVM Express' },
    { title: 'SNIA Solid State Storage Performance Test Specification (PTS)', url: 'https://www.snia.org/tech_activities/standards/curr_standards/pts', source: 'SNIA' },
    { title: 'GenICam standard (SFNC: chunk data, timestamps)', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' },
    { title: 'TIFF Revision 6.0 (multi-page containers)', url: 'https://www.itu.int/itudoc/itu-t/com16/tiff-fx/docs/tiff6.pdf', source: 'Adobe (ITU mirror)' },
  ],
  tags: ['storage', 'recording', 'retention', 'duty cycle', 'TiB', 'NVMe', 'SLC cache', 'TBW', 'DWPD', 'RAID', 'ring buffer'],
};

export default meta;
