/**
 * Data flow of a RealSense D405-class camera, as described in Intel's D400 datasheet (337029).
 * Internal block partitioning of the ASIC is NOT public; the "matching engine" block is a model.
 */
export default function M17RealsenseD4() {
  const box = (x: number, y: number, w: number, h: number, t: string, s?: string, stroke = 'var(--ink)') => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="var(--panel-2)" stroke={stroke} strokeWidth={1.5} />
      <text x={x + w / 2} y={y + (s ? h / 2 - 2 : h / 2 + 4)} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="var(--ink)">{t}</text>
      {s && <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" fontSize={9.5} fill="var(--muted)">{s}</text>}
    </g>
  );
  const arrow = (x1: number, y1: number, x2: number, y2: number, label?: string, color = 'var(--accent)') => (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={2} markerEnd="url(#m17-d4a)" />
      {label && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} textAnchor="middle" fontSize={9.5} fill="var(--muted)">{label}</text>}
    </g>
  );
  return (
    <figure>
      <svg viewBox="0 0 880 330" className="w-full h-auto" role="img" aria-label="RealSense D405 data flow: two OV9782 global shutter imagers over MIPI CSI-2 into Vision Processor D4, rectification and stereo matching, depth and colour streams over USB to the host">
        <defs>
          <marker id="m17-d4a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" />
          </marker>
        </defs>
        <text x={20} y={22} fontSize={11} fill="var(--muted)">Depth module D401 (18 mm baseline)</text>
        {box(20, 35, 150, 60, 'Left imager', 'OV9782 · 1280×800 · GS')}
        {box(20, 130, 150, 60, 'Right imager', 'OV9782 · 1280×800 · GS')}
        <rect x={230} y={20} width={420} height={250} rx={10} fill="none" stroke="var(--accent)" strokeWidth={2} />
        <text x={440} y={40} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="var(--accent)">Vision Processor D4 Board V4 (D4 ASIC + discrete colour ISP)</text>
        {arrow(170, 65, 248, 80, 'CSI-2, 2 lanes')}
        {arrow(170, 160, 248, 120, 'CSI-2, 2 lanes')}
        {box(250, 60, 120, 75, 'Rectification', 'distortion + alignment')}
        {box(395, 60, 120, 75, 'Stereo matching*', 'cost + aggregation')}
        {box(540, 60, 100, 75, 'Depth out', 'Z16 (depth units)')}
        {arrow(370, 97, 393, 97)}
        {arrow(515, 97, 538, 97)}
        {box(250, 165, 180, 55, 'Colour path', 'left imager → discrete colour ISP')}
        {box(450, 165, 190, 55, 'Control', 'I²C, GPIO, SPI flash FW')}
        {arrow(170, 75, 248, 190, '', 'var(--info)')}
        {box(700, 70, 160, 60, 'USB 3.1 Gen 1 device', 'UVC streams')}
        {arrow(640, 97, 698, 100)}
        {arrow(430, 192, 698, 118, '', 'var(--info)')}
        {box(700, 170, 160, 60, 'Host PC', 'librealsense SDK 2.0')}
        {arrow(780, 130, 780, 168)}
        {box(20, 230, 150, 45, 'SPI flash 16 Mb', 'firmware')}
        {box(20, 285, 150, 35, '24 MHz clock', '')}
        <text x={440} y={300} textAnchor="middle" fontSize={10} fill="var(--muted)">*Internal partition of the matching engine is a simplified model; Intel publishes features, not the micro-architecture.</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        D405 data flow from Intel D400 datasheet 337029 (imagers, MIPI ports, rectification, USB, flash, clock). The colour image is produced from the left imager via a colour ISP; D405 has no dedicated RGB sensor and no IR projector.
      </figcaption>
    </figure>
  );
}
