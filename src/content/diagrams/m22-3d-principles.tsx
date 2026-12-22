import type { ReactNode } from 'react';

/**
 * Four 3D measurement principles side by side: laser triangulation,
 * stereo, structured light and time-of-flight.
 */
function Panel({ x, title, children }: { x: number; title: string; children: ReactNode }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="4" y="4" width="152" height="232" rx="6" fill="var(--panel)" stroke="var(--line)" />
      <text x="80" y="24" fontSize="12" textAnchor="middle" fill="var(--ink)" fontWeight="600">{title}</text>
      {/* surface */}
      <path d="M14 200 L60 200 L60 175 L110 175 L110 200 L146 200" fill="none" stroke="var(--ink)" strokeWidth="2" />
      {children}
    </g>
  );
}

export default function M22Principles() {
  return (
    <figure>
      <svg viewBox="0 0 640 260" className="w-full h-auto" role="img" aria-label="Comparison of laser triangulation, stereo, structured light and time-of-flight principles">
        <Panel x={0} title="Laser triangulation">
          <rect x="70" y="36" width="20" height="14" fill="var(--panel-2)" stroke="var(--bad)" />
          <line x1="80" y1="50" x2="80" y2="175" stroke="var(--bad)" strokeWidth="2" />
          <rect x="20" y="50" width="24" height="16" fill="var(--panel-2)" stroke="var(--accent)" />
          <line x1="32" y1="66" x2="80" y2="175" stroke="var(--accent)" strokeDasharray="4 3" />
          <text x="80" y="224" fontSize="10" textAnchor="middle" fill="var(--muted)">1 line / frame, move part</text>
        </Panel>
        <Panel x={160} title="Stereo (passive/active)">
          <rect x="22" y="40" width="24" height="16" fill="var(--panel-2)" stroke="var(--accent)" />
          <rect x="114" y="40" width="24" height="16" fill="var(--panel-2)" stroke="var(--accent)" />
          <line x1="34" y1="56" x2="85" y2="175" stroke="var(--accent)" strokeDasharray="4 3" />
          <line x1="126" y1="56" x2="85" y2="175" stroke="var(--accent)" strokeDasharray="4 3" />
          <line x1="46" y1="48" x2="114" y2="48" stroke="var(--muted)" />
          <text x="80" y="44" fontSize="10" textAnchor="middle" fill="var(--muted)">baseline B</text>
          <circle cx="80" cy="70" r="5" fill="var(--info)" opacity="0.6" />
          <text x="80" y="224" fontSize="10" textAnchor="middle" fill="var(--muted)">Z = f·B / d (± IR pattern)</text>
        </Panel>
        <Panel x={320} title="Structured light">
          <rect x="66" y="36" width="28" height="16" fill="var(--panel-2)" stroke="var(--warn)" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={i} x1="80" y1="52" x2={30 + i * 20} y2="190" stroke="var(--warn)" strokeWidth={i % 2 ? 1 : 3} opacity="0.7" />
          ))}
          <rect x="18" y="60" width="24" height="16" fill="var(--panel-2)" stroke="var(--accent)" />
          <text x="80" y="224" fontSize="10" textAnchor="middle" fill="var(--muted)">Gray code + phase shift</text>
        </Panel>
        <Panel x={480} title="Time-of-Flight">
          <rect x="62" y="36" width="36" height="16" fill="var(--panel-2)" stroke="var(--ok)" />
          <path d="M70 52 L70 175" stroke="var(--ok)" strokeWidth="2" strokeDasharray="6 4" />
          <path d="M90 175 L90 52" stroke="var(--ok)" strokeWidth="2" strokeDasharray="2 3" />
          <text x="100" y="110" fontSize="10" fill="var(--ok)">t</text>
          <text x="80" y="224" fontSize="10" textAnchor="middle" fill="var(--muted)">d = c·t / 2 or c·φ / (4πf)</text>
        </Panel>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Four families of 3D measurement. Triangulation-based methods (laser, stereo, structured light) get depth from an angle across a baseline, so their error grows roughly with Z². Time-of-flight measures the round-trip time or phase of light, so its error is roughly constant with distance but limited by timing resolution and multipath.
      </figcaption>
    </figure>
  );
}
