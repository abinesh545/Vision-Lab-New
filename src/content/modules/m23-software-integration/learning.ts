import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm23-f1', front: 'P/Invoke', back: 'Platform Invoke: .NET calls exported C functions in native DLLs, marshalling arguments across the boundary.' },
  { id: 'm23-f2', front: 'SafeHandle', back: 'Wraps a native handle; guarantees release (ReleaseHandle) and protects against handle recycling during calls.' },
  { id: 'm23-f3', front: 'Callback delegate lifetime rule', back: 'Keep the delegate referenced (field) as long as native code may call it; otherwise the GC collects it → crash.' },
  { id: 'm23-f4', front: 'GenTL producer', back: 'A .cti plugin implementing the GenTL C interface for a transport (GigE, USB3, CXP); found via GENICAM_GENTL64_PATH.' },
  { id: 'm23-f5', front: 'GenTL buffer lifecycle', back: 'DSAnnounceBuffer → DSQueueBuffer → DSStartAcquisition → EVENT_NEW_BUFFER → process → DSQueueBuffer; shutdown: stop, DSFlushQueue, DSRevokeBuffer.' },
  { id: 'm23-f6', front: 'GenICam access modes', back: 'RW, RO, WO, NA (not available now), NI (not implemented).' },
  { id: 'm23-f7', front: 'TLParamsLocked', back: 'Set during acquisition; makes payload-defining features (Width, Height, PixelFormat) read-only.' },
  { id: 'm23-f8', front: 'GVCP discovery', back: 'DISCOVERY_CMD broadcast on UDP 3956; cameras answer DISCOVERY_ACK; FORCEIP fixes wrong subnets.' },
  { id: 'm23-f9', front: 'Buffer pool sizing', back: 'N ≥ fps × worst-case latency + buffers in flight + margin.' },
  { id: 'm23-f10', front: 'Drop policies', back: 'Drop newest, drop oldest, block, stop/alarm — choose explicitly and count drops.' },
  { id: 'm23-f11', front: 'User sets', back: 'Non-volatile camera configurations: UserSetSelector, UserSetSave, UserSetLoad, UserSetDefault.' },
  { id: 'm23-f12', front: 'Filter driver vs socket driver', back: 'Filter: NDIS filter writing GVSP payload directly to buffers (low CPU). Socket: normal UDP stack (compatible, more CPU).' },
  { id: 'm23-f13', front: 'Incomplete frame', back: 'Buffer completed with missing packets/transfers; never measure on it; count and alarm.' },
  { id: 'm23-f14', front: 'Callback thread rules', back: 'Fast, non-blocking, catch all exceptions, no UI access, hand off to a bounded queue.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm23-e1',
    title: 'Size the buffer pool and memory',
    difficulty: 'foundation',
    prompt:
      'A 12 MP camera (4096 × 3000, Mono8, PayloadSize = 12,288,000 B) runs at 30 fps. The consumer can stall for up to 500 ms; 3 buffers are in flight; use a margin of 4. How many buffers, and how much locked memory?',
    hints: ['N = fps × t + in-flight + margin.'],
    solution: String.raw`$N = 30 \times 0.5 + 3 + 4 = 15 + 7 = 22$ buffers.

Memory $= 22 \times 12\,288\,000 = 270\,336\,000$ B ≈ 270 MB (≈ 258 MiB).`,
  },
  {
    id: 'm23-e2',
    title: 'Find the bug',
    difficulty: 'intermediate',
    prompt:
      'Code: `Native.RegisterCallback(dev, (p, ctx) => { var bmp = ToBitmap(p); pictureBox.Image = bmp; Native.Requeue(p); }, IntPtr.Zero);` List every problem and propose a fix.',
    hints: ['Think: delegate lifetime, thread, exceptions, disposal, ownership order.'],
    solution:
      '1) The lambda delegate is not stored → the GC can collect it → random crash. Store it in a field.\n\n2) `pictureBox.Image` is set from the SDK thread → cross-thread UI access. Use `BeginInvoke` with the latest frame only.\n\n3) Exceptions (e.g. in `ToBitmap`) escape into native code and the buffer is never requeued. Wrap in try/catch and requeue in `finally`.\n\n4) The old `pictureBox.Image` bitmap is never disposed → GDI/memory leak.\n\n5) If `ToBitmap` wraps the native pointer without copying, requeueing invalidates the image while it is displayed. Copy first (or requeue only after the display is done).\n\n6) Heavy work in the callback stalls acquisition. Enqueue into a bounded channel and process elsewhere.',
  },
  {
    id: 'm23-e3',
    title: 'Diagnose frame loss',
    difficulty: 'advanced',
    prompt:
      'A GigE camera at 50 fps shows: frame-ID gaps ≈ 2 %, incomplete frames ≈ 0, resend requests ≈ 0, CPU of the processing thread spikes to 100 % for 300 ms every 10 s. Pool size 8. Explain the cause and give two fixes.',
    hints: ['Which counter would rise for network problems?', 'How many frames arrive during 300 ms?'],
    solution: String.raw`No incomplete frames or resends → the network is fine. During a 300 ms stall, $50 \times 0.3 = 15$ frames arrive, but only 8 buffers exist (minus those in flight). The driver has no free buffer and drops whole frames → ID gaps.

Fixes: (1) Decouple with a quick copy + immediate requeue and a bounded channel sized ≥ 15 + margin; (2) remove the stall (e.g. a periodic synchronous disk flush or large GC allocations — use pooled arrays, an async writer); (3) or increase the native pool to ≥ $50\times0.3 + 3 + 4 = 22$.`,
  },
];
