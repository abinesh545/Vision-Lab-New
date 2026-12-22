/**
 * m06 — Cross-section of a BSI-style pixel stack plus the 4T pixel schematic.
 * Educational model, not to scale.
 */
export default function M06Pixel4T() {
  return (
    <figure className="my-6">
      <svg viewBox="0 0 760 360" className="w-full h-auto" role="img" aria-label="Pixel stack cross-section (microlens, colour filter, silicon photodiode) and the 4T pixel circuit with transfer gate, floating diffusion, reset, source follower and row select transistors">
        {/* ---------- Left: optical / silicon stack ---------- */}
        <text x="150" y="20" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">Pixel stack (one photosite)</text>
        {/* photons */}
        {[110, 150, 190].map((x) => (
          <g key={x}>
            <line x1={x} y1="30" x2={150 + (x - 150) * 0.3} y2="120" stroke="var(--warn)" strokeWidth="1.5" markerEnd="url(#m06arrow)" />
          </g>
        ))}
        <text x="232" y="48" fontSize="11" fill="var(--warn)">photons hν</text>
        {/* microlens */}
        <path d="M 80 95 Q 150 40 220 95 Z" fill="var(--panel-2)" stroke="var(--accent)" strokeWidth="1.5" />
        <text x="232" y="90" fontSize="11" fill="var(--ink)">microlens</text>
        {/* colour filter */}
        <rect x="80" y="95" width="140" height="18" fill="var(--ok)" opacity="0.35" stroke="var(--ink)" strokeWidth="0.8" />
        <text x="232" y="108" fontSize="11" fill="var(--ink)">colour filter (if colour)</text>
        {/* AR / oxide */}
        <rect x="80" y="113" width="140" height="10" fill="var(--panel-2)" stroke="var(--line)" />
        <text x="232" y="122" fontSize="11" fill="var(--muted)">anti-reflection / oxide</text>
        {/* silicon */}
        <rect x="80" y="123" width="140" height="120" fill="var(--panel-2)" stroke="var(--ink)" strokeWidth="1" />
        <rect x="100" y="140" width="100" height="70" rx="6" fill="var(--info)" opacity="0.25" stroke="var(--info)" strokeDasharray="4 3" />
        <text x="150" y="160" textAnchor="middle" fontSize="11" fill="var(--ink)">depletion region</text>
        <text x="150" y="176" textAnchor="middle" fontSize="11" fill="var(--ink)">(n-well, pinned p⁺ cap)</text>
        <circle cx="130" cy="193" r="5" fill="var(--bad)" />
        <text x="130" y="196" textAnchor="middle" fontSize="8" fill="var(--panel)">−</text>
        <circle cx="168" cy="196" r="5" fill="var(--accent)" />
        <text x="168" y="199" textAnchor="middle" fontSize="8" fill="var(--panel)">+</text>
        <text x="232" y="180" fontSize="11" fill="var(--ink)">silicon: photon → e⁻/h⁺ pair</text>
        <text x="232" y="196" fontSize="11" fill="var(--muted)">E_photon &gt; E_g = 1.12 eV</text>
        {/* metal wiring (BSI: below) */}
        <rect x="80" y="243" width="140" height="40" fill="var(--line)" opacity="0.6" stroke="var(--ink)" strokeWidth="0.8" />
        {[95, 130, 165, 200].map((x) => (
          <rect key={x} x={x - 8} y="252" width="16" height="6" fill="var(--muted)" />
        ))}
        <text x="232" y="262" fontSize="11" fill="var(--ink)">metal wiring + transistors</text>
        <text x="232" y="276" fontSize="11" fill="var(--muted)">(BSI: below silicon; FSI: above it)</text>
        <text x="150" y="310" textAnchor="middle" fontSize="11" fill="var(--muted)">BSI: light enters from the thinned back side</text>

        {/* ---------- Right: 4T schematic ---------- */}
        <text x="580" y="20" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">4T pixel circuit</text>
        {/* VDD rail */}
        <line x1="470" y1="50" x2="720" y2="50" stroke="var(--ink)" strokeWidth="1.5" />
        <text x="725" y="54" fontSize="11" fill="var(--ink)">V_DD</text>
        {/* photodiode */}
        <polygon points="440,250 460,250 450,232" fill="none" stroke="var(--info)" strokeWidth="1.5" />
        <line x1="440" y1="232" x2="460" y2="232" stroke="var(--info)" strokeWidth="1.5" />
        <line x1="450" y1="250" x2="450" y2="290" stroke="var(--ink)" />
        <line x1="440" y1="290" x2="460" y2="290" stroke="var(--ink)" />
        <text x="410" y="246" fontSize="11" fill="var(--info)">PPD</text>
        <line x1="450" y1="232" x2="450" y2="200" stroke="var(--ink)" />
        {/* TG */}
        <line x1="450" y1="200" x2="490" y2="200" stroke="var(--ink)" />
        <rect x="490" y="190" width="30" height="20" fill="var(--panel-2)" stroke="var(--accent)" strokeWidth="1.5" />
        <text x="505" y="204" textAnchor="middle" fontSize="10" fill="var(--ink)">TG</text>
        <line x1="520" y1="200" x2="560" y2="200" stroke="var(--ink)" />
        {/* FD node */}
        <circle cx="560" cy="200" r="4" fill="var(--warn)" />
        <text x="540" y="226" fontSize="11" fill="var(--warn)">FD (C_FD)</text>
        <line x1="560" y1="200" x2="560" y2="160" stroke="var(--ink)" />
        {/* RST */}
        <rect x="545" y="110" width="30" height="20" fill="var(--panel-2)" stroke="var(--accent)" strokeWidth="1.5" />
        <text x="560" y="124" textAnchor="middle" fontSize="10" fill="var(--ink)">RST</text>
        <line x1="560" y1="160" x2="560" y2="130" stroke="var(--ink)" />
        <line x1="560" y1="110" x2="560" y2="50" stroke="var(--ink)" />
        {/* SF */}
        <line x1="560" y1="180" x2="620" y2="180" stroke="var(--ink)" />
        <rect x="620" y="140" width="30" height="40" fill="var(--panel-2)" stroke="var(--ok)" strokeWidth="1.5" />
        <text x="635" y="164" textAnchor="middle" fontSize="10" fill="var(--ink)">SF</text>
        <line x1="635" y1="140" x2="635" y2="50" stroke="var(--ink)" />
        <line x1="635" y1="180" x2="635" y2="220" stroke="var(--ink)" />
        {/* RS */}
        <rect x="620" y="220" width="30" height="20" fill="var(--panel-2)" stroke="var(--accent)" strokeWidth="1.5" />
        <text x="635" y="234" textAnchor="middle" fontSize="10" fill="var(--ink)">RS</text>
        <line x1="635" y1="240" x2="635" y2="300" stroke="var(--ink)" />
        {/* column line */}
        <line x1="700" y1="70" x2="700" y2="330" stroke="var(--info)" strokeWidth="2" />
        <line x1="635" y1="300" x2="700" y2="300" stroke="var(--ink)" />
        <text x="706" y="320" fontSize="11" fill="var(--info)">column</text>
        <text x="706" y="334" fontSize="11" fill="var(--info)">→ CDS + ADC</text>
        <text x="460" y="330" fontSize="11" fill="var(--muted)">V_FD = Q / C_FD  ·  CG = q / C_FD</text>
        <defs>
          <marker id="m06arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--warn)" />
          </marker>
        </defs>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Left: a back-side-illuminated photosite (simplified, not to scale). Right: the 4T pixel — pinned photodiode (PPD), transfer gate (TG), floating diffusion (FD), reset (RST), source follower (SF) and row select (RS) onto the column line.
      </figcaption>
    </figure>
  );
}
