import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learning';

const meta: ModuleMeta = {
  id: 'm23',
  number: 23,
  slug: 'software-integration',
  title: 'Camera Software & Hardware Integration',
  summary:
    'The full path from a C# call to the camera sensor and back: firmware, drivers, SDKs, P/Invoke interop, GenICam configuration, GenTL buffer ownership, threading, bounded producer–consumer pipelines, error handling and diagnostics.',
  domain: 'software',
  difficulty: 'advanced',
  estimatedMinutes: 90,
  prerequisites: ['m11', 'm15', 'm18', 'm19'],
  related: ['m17', 'm24', 'm25', 'm16'],
  keyFormulas: [
    { label: 'Buffer pool size', latex: String.raw`N_{buf} \ge f_{fps}\,t_{worst} + N_{in\text{-}flight} + N_{margin}` },
    { label: 'Camera data rate', latex: String.raw`R = W \cdot H \cdot \tfrac{b}{8} \cdot f_{fps}`, calcId: 'camera-bandwidth' },
  ],
  calculators: ['camera-bandwidth', 'raw-image-size'],
  simulations: ['bandwidth-pipeline', 'memory-inspector', 'usb-signal'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'GenICam standard (GenApi, SFNC, GenTL)', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' },
    { title: 'GenICam GenTL standard document', url: 'https://www.emva.org/standards-technology/genicam/genicam-downloads/', source: 'EMVA' },
    { title: 'GigE Vision standard', url: 'https://www.automate.org/vision/vision-standards/vision-standards-gige-vision', source: 'A3 / AIA' },
    { title: 'Platform Invoke (P/Invoke)', url: 'https://learn.microsoft.com/en-us/dotnet/standard/native-interop/pinvoke', source: 'Microsoft' },
    { title: 'Native interop best practices', url: 'https://learn.microsoft.com/en-us/dotnet/standard/native-interop/best-practices', source: 'Microsoft' },
    { title: 'System.Threading.Channels', url: 'https://learn.microsoft.com/en-us/dotnet/core/extensions/channels', source: 'Microsoft' },
    { title: 'SafeHandle class', url: 'https://learn.microsoft.com/en-us/dotnet/api/system.runtime.interopservices.safehandle', source: 'Microsoft' },
    { title: 'Harvesters — GenTL consumer for Python', url: 'https://github.com/genicam/harvesters', source: 'GenICam / GitHub' },
  ],
  tags: ['SDK', 'driver', 'P/Invoke', 'SafeHandle', 'GenICam', 'GenTL', 'buffers', 'threading', 'Channels', 'producer-consumer', 'GigE Vision', 'USB3 Vision'],
};

export default meta;
