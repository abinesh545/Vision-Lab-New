/**
 * m01 – Optical part of the electromagnetic spectrum (200–1800 nm, linear scale)
 * with the response ranges of silicon and InGaAs detectors.
 * x = 40 + (λ − 200 nm) · 0.45 px/nm
 */
const X = (nm: number) => 40 + (nm - 200) * 0.45;

const ticks = [200, 400, 600, 800, 1000, 1200, 1400, 1600, 1800];

const bands: { from: number; to: number; label: string; fill: string }[] = [
  { from: 200, to: 380, label: 'UV', fill: 'var(--info)' },
  { from: 750, to: 1000, label: 'NIR', fill: 'var(--warn)' },
  { from: 1000, to: 1800, label: 'SWIR (to ~2500 nm)', fill: 'var(--bad)' },
];

export default function M01EmSpectrum() {
  return (
    <figure>
      <svg viewBox="0 0 800 300" className="w-full h-auto" role="img" aria-label="Optical spectrum from 200 to 1800 nanometres showing UV, visible, NIR and SWIR bands with silicon and InGaAs sensitivity ranges">
        <defs>
          <linearGradient id="m01-vis" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#7a00c8" />
            <stop offset="18%" stopColor="#2a3cff" />
            <stop offset="35%" stopColor="#00b4ff" />
            <stop offset="50%" stopColor="#00c040" />
            <stop offset="65%" stopColor="#e0e000" />
            <stop offset="80%" stopColor="#ff8000" />
            <stop offset="100%" stopColor="#c00000" />
          </linearGradient>
        </defs>

        {/* band bar */}
        {bands.map((b) => (
          <g key={b.label}>
            <rect x={X(b.from)} y={60} width={X(b.to) - X(b.from)} height={46} fill={b.fill} opacity={0.25} stroke="var(--line)" />
            <text x={(X(b.from) + X(b.to)) / 2} y={88} textAnchor="middle" fontSize={13} fill="var(--ink)">{b.label}</text>
          </g>
        ))}
        <rect x={X(380)} y={60} width={X(750) - X(380)} height={46} fill="url(#m01-vis)" stroke="var(--line)" />
        <text x={(X(380) + X(750)) / 2} y={88} textAnchor="middle" fontSize={13} fill="#ffffff" fontWeight={600}>Visible 380–750 nm</text>

        {/* axis */}
        <line x1={X(200)} y1={112} x2={X(1800)} y2={112} stroke="var(--ink)" />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={X(t)} y1={112} x2={X(t)} y2={118} stroke="var(--ink)" />
            <text x={X(t)} y={132} textAnchor="middle" fontSize={11} fill="var(--muted)">{t}</text>
          </g>
        ))}
        <text x={X(1800)} y={148} textAnchor="end" fontSize={11} fill="var(--muted)">wavelength λ (nm)</text>

        {/* detector ranges */}
        <rect x={X(300)} y={170} width={X(1100) - X(300)} height={22} rx={4} fill="var(--accent)" opacity={0.3} />
        <text x={X(320)} y={186} fontSize={12} fill="var(--ink)">Silicon CMOS/CCD (~300–1100 nm, band-gap cut-off ≈ 1107 nm)</text>
        <rect x={X(900)} y={204} width={X(1700) - X(900)} height={22} rx={4} fill="var(--ok)" opacity={0.3} />
        <text x={X(920)} y={220} fontSize={12} fill="var(--ink)">InGaAs (~900–1700 nm standard)</text>

        {/* typical LED / laser lines */}
        {[{ l: 365, t: '365 UV' }, { l: 470, t: '470 blue' }, { l: 525, t: '525 green' }, { l: 630, t: '630 red' }, { l: 850, t: '850 IR' }, { l: 940, t: '940' }, { l: 1550, t: '1550 SWIR' }].map((s) => (
          <g key={s.l}>
            <line x1={X(s.l)} y1={240} x2={X(s.l)} y2={256} stroke="var(--ink)" strokeWidth={2} />
            <text x={X(s.l)} y={272} textAnchor="middle" fontSize={10} fill="var(--muted)">{s.t}</text>
          </g>
        ))}
        <text x={40} y={292} fontSize={11} fill="var(--muted)">Common machine-vision LED / laser wavelengths (nm)</text>
        <text x={40} y={40} fontSize={13} fill="var(--ink)" fontWeight={600}>Shorter λ → higher photon energy E = hc/λ</text>
        <text x={760} y={40} textAnchor="end" fontSize={13} fill="var(--ink)" fontWeight={600}>Longer λ → lower energy</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        The optical spectrum used in machine vision (linear scale). Silicon sensors stop responding near 1.1 µm because photons there carry less energy than the 1.12 eV band gap; SWIR imaging needs InGaAs.
      </figcaption>
    </figure>
  );
}
