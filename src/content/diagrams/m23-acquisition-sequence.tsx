/**
 * Sequence diagram: C# application → managed wrapper → native SDK / GenTL →
 * OS driver → camera, and the frame path back via DMA and callbacks.
 */
const lanes = [
  { x: 60, label: 'C# app' },
  { x: 170, label: 'Managed wrapper' },
  { x: 290, label: 'Native SDK / GenTL' },
  { x: 410, label: 'OS driver + DMA' },
  { x: 520, label: 'Bus' },
  { x: 600, label: 'Camera FW + sensor' },
];

type Msg = { y: number; from: number; to: number; text: string; ret?: boolean };
const msgs: Msg[] = [
  { y: 70, from: 0, to: 1, text: 'cam.Open() / ExposureTime = 500' },
  { y: 92, from: 1, to: 2, text: 'P/Invoke: SetFloatNode()' },
  { y: 114, from: 2, to: 3, text: 'GenApi → register write' },
  { y: 136, from: 3, to: 5, text: 'GVCP WRITEREG / U3V control xfer' },
  { y: 158, from: 5, to: 2, text: 'ACK', ret: true },
  { y: 186, from: 0, to: 2, text: 'Announce + queue N buffers (DSAnnounceBuffer / DSQueueBuffer)' },
  { y: 208, from: 2, to: 5, text: 'AcquisitionStart' },
  { y: 236, from: 5, to: 3, text: 'expose → read out → stream packets (GVSP / U3V bulk)' },
  { y: 258, from: 3, to: 3, text: 'DMA into pre-announced host buffer' },
  { y: 280, from: 3, to: 2, text: 'transfer complete → NEW_BUFFER event', ret: true },
  { y: 302, from: 2, to: 1, text: 'callback on SDK thread (native ptr)', ret: true },
  { y: 324, from: 1, to: 0, text: 'FrameArrived(view over native memory)', ret: true },
  { y: 346, from: 0, to: 0, text: 'copy / enqueue to Channel → process' },
  { y: 368, from: 0, to: 2, text: 'Requeue buffer (DSQueueBuffer)' },
];

export default function M23AcquisitionSequence() {
  return (
    <figure>
      <svg viewBox="0 0 660 395" className="w-full h-auto" role="img" aria-label="Sequence diagram of camera configuration and frame acquisition from C# to hardware and back">
        <defs>
          <marker id="m23-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>
        {lanes.map((l) => (
          <g key={l.label}>
            <rect x={l.x - 48} y="14" width="96" height="26" rx="4" fill="var(--panel-2)" stroke="var(--line)" />
            <text x={l.x} y="31" fontSize="10" textAnchor="middle" fill="var(--ink)">{l.label}</text>
            <line x1={l.x} y1="40" x2={l.x} y2="385" stroke="var(--line)" strokeDasharray="4 4" />
          </g>
        ))}
        <rect x="4" y="52" width="652" height="116" fill="var(--accent)" opacity="0.05" />
        <text x="8" y="64" fontSize="9" fill="var(--accent)">configure</text>
        <rect x="4" y="174" width="652" height="206" fill="var(--ok)" opacity="0.05" />
        <text x="8" y="186" fontSize="9" fill="var(--ok)">acquire</text>
        {msgs.map((m) => {
          const x1 = lanes[m.from].x;
          const x2 = lanes[m.to].x;
          if (m.from === m.to) {
            return (
              <g key={m.y}>
                <path d={`M${x1} ${m.y - 6} h22 v10 h-20`} fill="none" stroke="var(--ink)" markerEnd="url(#m23-arrow)" />
                <text x={x1 + (m.from === 0 ? 28 : -26)} y={m.y - 2} fontSize="9.5" textAnchor={m.from === 0 ? 'start' : 'end'} fill="var(--ink)">{m.text}</text>
              </g>
            );
          }
          const mid = (x1 + x2) / 2;
          return (
            <g key={m.y}>
              <line x1={x1} y1={m.y} x2={x2} y2={m.y} stroke={m.ret ? 'var(--info)' : 'var(--ink)'} strokeDasharray={m.ret ? '5 3' : undefined} markerEnd="url(#m23-arrow)" />
              <text x={mid} y={m.y - 4} fontSize="9.5" textAnchor="middle" fill={m.ret ? 'var(--info)' : 'var(--ink)'}>{m.text}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        One configuration write and one frame round-trip. Solid arrows are calls/commands; dashed arrows are completions and callbacks. The frame data is written by DMA straight into a buffer that the application announced in advance, and that buffer must be requeued after use.
      </figcaption>
    </figure>
  );
}
