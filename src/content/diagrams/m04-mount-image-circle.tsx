/**
 * m04 – (left) C-mount vs CS-mount flange focal distance; (right) a 2/3" image
 * circle (Ø 11 mm) compared with three sensor formats. Right panel: 10 px = 1 mm.
 */
export default function M04MountImageCircle() {
  const cx = 560;
  const cy = 150;
  const sensors = [
    { w: 67.5, h: 56.1, label: '1/1.8″ IMX548: 6.75 × 5.61 mm (Ø 8.78)', color: 'var(--ok)', y: 238 },
    { w: 88, h: 66, label: '2/3″: 8.8 × 6.6 mm (Ø 11.0)', color: 'var(--accent)', y: 254 },
    { w: 128, h: 96, label: '1″: 12.8 × 9.6 mm (Ø 16.0) → dark corners', color: 'var(--bad)', y: 270 },
  ];
  return (
    <figure>
      <svg viewBox="0 0 760 290" className="w-full h-auto" role="img" aria-label="Left: C-mount flange focal distance 17.526 millimetres versus CS-mount 12.526 millimetres with a 5 millimetre spacer. Right: a two-thirds inch image circle covering a one over one point eight inch and a two-thirds inch sensor but not a one inch sensor">
        <defs>
          <marker id="m04m-h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>
        {/* ----- left: mount ----- */}
        <text x={190} y={20} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">Flange focal distance (to scale, 8 px = 1 mm)</text>
        {/* C-mount row */}
        <rect x={20} y={50} width={90} height={70} rx={4} fill="var(--panel-2)" stroke="var(--ink)" />
        <text x={65} y={90} textAnchor="middle" fontSize={11} fill="var(--ink)">C lens</text>
        <line x1={110} y1={40} x2={110} y2={130} stroke="var(--ink)" strokeWidth={3} />
        <rect x={110} y={66} width={20} height={38} fill="none" stroke="var(--muted)" strokeDasharray="2 2" />
        <text x={120} y={62} textAnchor="middle" fontSize={9} fill="var(--muted)">1″-32 UN</text>
        <line x1={110 + 17.526 * 8} y1={45} x2={110 + 17.526 * 8} y2={125} stroke="var(--info)" strokeWidth={4} />
        <text x={110 + 17.526 * 8 + 8} y={90} fontSize={10} fill="var(--info)">sensor</text>
        <line x1={110} y1={138} x2={110 + 17.526 * 8} y2={138} stroke="var(--ink)" markerStart="url(#m04m-h)" markerEnd="url(#m04m-h)" />
        <text x={110 + 17.526 * 4} y={152} textAnchor="middle" fontSize={11} fill="var(--ink)">C-mount 17.526 mm</text>
        {/* CS-mount row with spacer */}
        <rect x={20} y={175} width={90} height={70} rx={4} fill="var(--panel-2)" stroke="var(--ink)" />
        <text x={65} y={215} textAnchor="middle" fontSize={11} fill="var(--ink)">C lens</text>
        <rect x={110} y={180} width={40} height={60} fill="var(--warn)" opacity={0.35} stroke="var(--warn)" />
        <text x={130} y={174} textAnchor="middle" fontSize={9} fill="var(--warn)">5 mm spacer</text>
        <line x1={150} y1={165} x2={150} y2={255} stroke="var(--ink)" strokeWidth={3} />
        <line x1={150 + 12.526 * 8} y1={170} x2={150 + 12.526 * 8} y2={250} stroke="var(--info)" strokeWidth={4} />
        <line x1={150} y1={262} x2={150 + 12.526 * 8} y2={262} stroke="var(--ink)" markerStart="url(#m04m-h)" markerEnd="url(#m04m-h)" />
        <text x={150 + 12.526 * 4} y={278} textAnchor="middle" fontSize={11} fill="var(--ink)">CS-mount camera 12.526 mm</text>

        {/* ----- right: image circle ----- */}
        <text x={cx} y={20} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">Image circle vs sensor (10 px = 1 mm)</text>
        <circle cx={cx} cy={cy - 30} r={55} fill="var(--accent)" opacity={0.08} stroke="var(--accent)" strokeWidth={2} strokeDasharray="6 3" />
        <text x={cx + 58} y={cy - 85} fontSize={10} fill="var(--accent)">2/3″ image circle Ø 11 mm</text>
        {sensors.map((s) => (
          <g key={s.label}>
            <rect x={cx - s.w / 2} y={cy - 30 - s.h / 2} width={s.w} height={s.h} fill="none" stroke={s.color} strokeWidth={2} />
            <rect x={cx - 110} y={s.y - 9} width={10} height={10} fill="none" stroke={s.color} strokeWidth={2} />
            <text x={cx - 94} y={s.y} fontSize={11} fill="var(--ink)">{s.label}</text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Left: a C-mount lens on a CS-mount camera needs a 5 mm spacer (17.526 − 12.526 = 5.000 mm); a CS lens on a C-mount camera can never reach focus. Right: a sensor is fully covered only if its diagonal is not larger than the lens image circle.
      </figcaption>
    </figure>
  );
}
