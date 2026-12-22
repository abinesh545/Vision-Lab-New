import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learn';

const meta: ModuleMeta = {
  id: 'm19',
  number: 19,
  slug: 'gige-interfaces',
  title: 'GigE & Industrial Camera Interfaces',
  summary:
    '1000BASE-T physics, Ethernet frame overhead and jumbo-frame efficiency, GigE Vision GVCP/GVSP, packet resend and heartbeat, NIC and switch tuning, multi-camera bandwidth, PTP and action commands, GenICam — and a comparison with USB3 Vision, MIPI CSI-2, Camera Link and CoaXPress.',
  domain: 'interfaces',
  difficulty: 'intermediate',
  estimatedMinutes: 110,
  prerequisites: ['m15', 'm17'],
  related: ['m18', 'm16', 'm23', 'm14'],
  keyFormulas: [
    { label: 'GVSP packet efficiency', latex: String.raw`\eta = \frac{\text{MTU} - 36}{\text{MTU} + 38}` },
    { label: '1000BASE-T line rate', latex: String.raw`4 \times 125\,\text{MBd} \times 2\,\text{bit} = 1000\ \text{Mbit/s}` },
    { label: 'Camera data rate', latex: String.raw`R = W\,H\,\text{bpp}\,f_{fps}`, calcId: 'camera-bandwidth' },
    { label: 'Multi-camera load', latex: String.raw`U = \frac{\sum_i R_i}{R_{link}\,\eta}`, calcId: 'multi-camera-bandwidth' },
    { label: 'Store-and-forward delay per hop', latex: String.raw`t = \frac{8\,L_{frame}}{R_{link}}` },
  ],
  calculators: ['camera-bandwidth', 'multi-camera-bandwidth', 'storage-capacity'],
  simulations: ['bandwidth-pipeline'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'GigE Vision standard', url: 'https://www.automate.org/vision/vision-standards/vision-standards-gige-vision', source: 'A3' },
    { title: 'USB3 Vision standard', url: 'https://www.automate.org/vision/vision-standards/vision-standards-usb3-vision', source: 'A3' },
    { title: 'Camera Link standard', url: 'https://www.automate.org/vision/vision-standards/vision-standards-camera-link', source: 'A3' },
    { title: 'GenICam standard', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' },
    { title: 'CoaXPress consortium / JIIA', url: 'https://www.coaxpress.com/', source: 'JIIA' },
    { title: 'Euresys white paper: CoaXPress 2.0 (Nov 2018)', url: 'https://multipix.com/wp-content/uploads/2019/10/Euresys_WhitePaper_CoaXPress2.0.pdf', source: 'Euresys' },
    { title: 'IEEE 802.3 Ethernet standard', url: 'https://standards.ieee.org/ieee/802.3/10422/', source: 'IEEE' },
    { title: 'IEEE 1588 Precision Time Protocol', url: 'https://standards.ieee.org/ieee/1588/6825/', source: 'IEEE' },
    { title: 'IANA service name and port registry (port 3956)', url: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml?search=3956', source: 'IANA' },
  ],
  tags: ['gige vision', 'ethernet', '1000base-t', 'pam-5', 'jumbo frames', 'mtu', 'gvcp', 'gvsp', 'packet resend', 'heartbeat', 'nic', 'switch', 'poe', 'ptp', 'ieee 1588', 'action command', 'genicam', 'camera link', 'coaxpress', 'usb3 vision'],
};

export default meta;
