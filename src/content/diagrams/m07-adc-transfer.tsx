/**
 * m07 — Ideal ADC staircase (3-bit for legibility) and a column single-slope ADC.
 */
export default function M07AdcTransfer() {
  const N = 8; // 3-bit
  const ox = 60;
  const oy = 280;
  const W = 280;
  const H = 240;
  const step = W / N;
  const codeH = H / N;
  const stairs: string[] = [];
  for (let k = 0; k < N; k++) {
    const x1 = ox + k * step;
    const x2 = ox + (k + 1) * step;
    const y = oy - k * codeH;
    stairs.push(`M ${x1} ${y} L ${x2} ${y}`);
    if (k < N - 1) stairs.push(`M ${x2} ${y} L ${x2} ${y - codeH}`);
  }
  return (
    <figure className="my-6">
      <svg viewBox="0 0 760 330" className="w-full h-auto" role="img" aria-label="Left: ideal 3-bit ADC staircase transfer function with LSB width, quantisation error and clipping at Vref. Right: column-parallel single-slope ADC with comparator, ramp generator and counter">
        <text x={ox + W / 2} y="22" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">Ideal transfer function (3-bit shown)</text>
        <line x1={ox} y1={oy} x2={ox + W + 30} y2={oy} stroke="var(--muted)" />
        <line x1={ox} y1={oy} x2={ox} y2={oy - H - 10} stroke="var(--muted)" />
        <line x1={ox} y1={oy} x2={ox + W} y2={oy - H} stroke="var(--info)" strokeDasharray="4 3" />
        <path d={stairs.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" />
        {/* clipping beyond Vref */}
        <line x1={ox + W} y1={oy - (N - 1) * codeH} x2={ox + W + 30} y2={oy - (N - 1) * codeH} stroke="var(--bad)" strokeWidth="2" />
        <text x={ox + W + 4} y={oy - (N - 1) * codeH - 6} fontSize="10" fill="var(--bad)">clips</text>
        {Array.from({ length: N }, (_, k) => (
          <text key={k} x={ox - 6} y={oy - k * codeH + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{k}</text>
        ))}
        <text x={ox + W} y={oy + 16} textAnchor="middle" fontSize="11" fill="var(--ink)">V_ref</text>
        <text x={ox + W / 2} y={oy + 16} textAnchor="middle" fontSize="11" fill="var(--ink)">V_ref/2 → code 4 (= 2^N/2)</text>
        <line x1={ox + W / 2} y1={oy} x2={ox + W / 2} y2={oy - 4 * codeH} stroke="var(--warn)" strokeDasharray="2 2" />
        <line x1={ox + step} y1={oy + 26} x2={ox + 2 * step} y2={oy + 26} stroke="var(--ink)" />
        <text x={ox + 1.5 * step} y={oy + 40} textAnchor="middle" fontSize="10" fill="var(--ink)">1 LSB = V_ref/2^N</text>
        <text x={ox + 6} y={oy - H} fontSize="10" fill="var(--info)">ideal line (unquantised)</text>

        {/* Single-slope ADC */}
        <text x="580" y="22" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">Column single-slope ADC</text>
        <rect x="430" y="50" width="90" height="30" rx="4" fill="var(--panel-2)" stroke="var(--ink)" />
        <text x="475" y="69" textAnchor="middle" fontSize="11" fill="var(--ink)">pixel column</text>
        <rect x="430" y="140" width="90" height="30" rx="4" fill="var(--panel-2)" stroke="var(--ink)" />
        <text x="475" y="159" textAnchor="middle" fontSize="11" fill="var(--ink)">ramp DAC</text>
        <polygon points="560,85 560,165 620,125" fill="var(--panel-2)" stroke="var(--accent)" strokeWidth="1.5" />
        <text x="578" y="129" fontSize="10" fill="var(--ink)">cmp</text>
        <line x1="520" y1="65" x2="540" y2="65" stroke="var(--ink)" />
        <line x1="540" y1="65" x2="540" y2="105" stroke="var(--ink)" />
        <line x1="540" y1="105" x2="560" y2="105" stroke="var(--ink)" />
        <line x1="520" y1="155" x2="540" y2="155" stroke="var(--ink)" />
        <line x1="540" y1="155" x2="540" y2="145" stroke="var(--ink)" />
        <line x1="540" y1="145" x2="560" y2="145" stroke="var(--ink)" />
        <line x1="620" y1="125" x2="650" y2="125" stroke="var(--ink)" />
        <rect x="650" y="105" width="80" height="40" rx="4" fill="var(--panel-2)" stroke="var(--ok)" />
        <text x="690" y="122" textAnchor="middle" fontSize="11" fill="var(--ink)">counter</text>
        <text x="690" y="137" textAnchor="middle" fontSize="10" fill="var(--muted)">latch → code</text>
        {/* ramp waveform */}
        <line x1="440" y1="290" x2="730" y2="290" stroke="var(--muted)" />
        <line x1="440" y1="290" x2="440" y2="190" stroke="var(--muted)" />
        <line x1="440" y1="290" x2="700" y2="200" stroke="var(--info)" strokeWidth="1.5" />
        <line x1="440" y1="240" x2="730" y2="240" stroke="var(--warn)" strokeDasharray="4 3" />
        <text x="446" y="234" fontSize="10" fill="var(--warn)">V_pixel</text>
        <line x1="584" y1="240" x2="584" y2="290" stroke="var(--bad)" strokeDasharray="2 2" />
        <text x="590" y="285" fontSize="10" fill="var(--bad)">ramp crosses → stop count</text>
        <text x="640" y="214" fontSize="10" fill="var(--info)">ramp</text>
        <text x="585" y="312" textAnchor="middle" fontSize="10" fill="var(--muted)">conversion time ≈ 2^N clock cycles (per CDS phase)</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Left: an ideal ADC maps a continuous voltage onto 2^N steps; inputs at or above V_ref clip to the top code. Right: in a CMOS sensor each column has its own comparator and counter; all columns of a row convert in parallel against one shared ramp.
      </figcaption>
    </figure>
  );
}
