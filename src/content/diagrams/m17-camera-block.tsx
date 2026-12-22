/**
 * Generic block diagram of an industrial USB3 Vision / GigE Vision area-scan camera.
 * Educational model: real products partition these functions differently.
 */
const Box = ({ x, y, w, h, title, sub, fill = 'var(--panel-2)', stroke = 'var(--ink)' }: {
  x: number; y: number; w: number; h: number; title: string; sub?: string; fill?: string; stroke?: string;
}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={6} fill={fill} stroke={stroke} strokeWidth={1.4} />
    <text x={x + w / 2} y={y + (sub ? h / 2 - 3 : h / 2 + 4)} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--ink)">{title}</text>
    {sub && <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle" fontSize={9.5} fill="var(--muted)">{sub}</text>}
  </g>
);

const Arrow = ({ x1, y1, x2, y2, color = 'var(--accent)', label, lx, ly, dashed }: {
  x1: number; y1: number; x2: number; y2: number; color?: string; label?: string; lx?: number; ly?: number; dashed?: boolean;
}) => (
  <g>
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={2} markerEnd="url(#m17-arrow)" strokeDasharray={dashed ? '5 4' : undefined} />
    {label && <text x={lx ?? (x1 + x2) / 2} y={ly ?? (y1 + y2) / 2 - 5} textAnchor="middle" fontSize={9.5} fill="var(--muted)">{label}</text>}
  </g>
);

export default function M17CameraBlock() {
  return (
    <figure>
      <svg viewBox="0 0 900 470" className="w-full h-auto" role="img" aria-label="Block diagram of a typical industrial USB3 or GigE camera: sensor, FPGA or SoC with ISP and frame buffer, flash, microcontroller, interface PHY, I/O and power">
        <defs>
          <marker id="m17-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="context-stroke" />
          </marker>
        </defs>

        {/* Housing */}
        <rect x={10} y={10} width={880} height={450} rx={14} fill="none" stroke="var(--line)" strokeWidth={2} strokeDasharray="8 6" />
        <text x={24} y={32} fontSize={11} fill="var(--muted)">Camera housing (heat path: sensor → PCB → aluminium body → mount)</text>

        {/* Optics + sensor */}
        <Box x={30} y={70} w={150} h={150} title="Image sensor" sub="pixel array + on-chip ADC" fill="var(--panel-2)" />
        <text x={105} y={160} textAnchor="middle" fontSize={9} fill="var(--muted)">CMOS, 10/12-bit</text>
        <text x={105} y={174} textAnchor="middle" fontSize={9} fill="var(--muted)">temp. diode</text>
        <path d="M 0 145 L 28 145" stroke="var(--warn)" strokeWidth={3} markerEnd="url(#m17-arrow)" />
        <text x={14} y={135} fontSize={9} fill="var(--warn)" textAnchor="middle">light</text>

        {/* FPGA / SoC */}
        <rect x={250} y={60} width={330} height={250} rx={10} fill="var(--panel-2)" stroke="var(--accent)" strokeWidth={2} />
        <text x={415} y={82} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--accent)">FPGA or camera SoC</text>
        <Box x={265} y={95} w={140} h={48} title="Sensor receiver" sub="LVDS / SLVS-EC / CSI-2" />
        <Box x={425} y={95} w={140} h={48} title="ISP / pre-processing" sub="DPC, FPN, LUT, debayer" />
        <Box x={265} y={160} w={140} h={48} title="Frame buffer ctrl" sub="DDR controller" />
        <Box x={425} y={160} w={140} h={48} title="Packetiser" sub="U3V / GVSP framing" />
        <Box x={265} y={225} w={300} h={70} title="Control CPU (soft-core or hard ARM)" sub="firmware: register map, GenICam features, trigger logic" />

        <Arrow x1={180} y1={120} x2={263} y2={119} label="pixel data (serial lanes)" lx={220} ly={108} />
        <Arrow x1={263} y1={190} x2={180} y2={190} color="var(--info)" label="I²C / SPI config" lx={220} ly={205} />
        <Arrow x1={405} y1={119} x2={423} y2={119} />
        <Arrow x1={495} y1={143} x2={495} y2={158} />
        <Arrow x1={405} y1={184} x2={423} y2={184} />

        {/* DDR */}
        <Box x={265} y={345} w={140} h={55} title="DDR SDRAM" sub="frame buffer" fill="var(--panel)" />
        <line x1={335} y1={208} x2={335} y2={343} stroke="var(--accent)" strokeWidth={2} markerEnd="url(#m17-arrow)" markerStart="url(#m17-arrow)" />

        {/* Flash */}
        <Box x={425} y={345} w={140} h={55} title="SPI / QSPI flash" sub="bitstream, FW, XML, user sets" fill="var(--panel)" />
        <line x1={495} y1={343} x2={495} y2={297} stroke="var(--info)" strokeWidth={2} markerEnd="url(#m17-arrow)" />

        {/* Interface */}
        <Box x={640} y={70} w={110} h={60} title="USB 3 ctrl" sub="or GigE MAC" />
        <Box x={640} y={150} w={110} h={60} title="PHY" sub="SerDes / 1000BASE-T" />
        <Arrow x1={567} y1={184} x2={638} y2={110} label="payload" lx={605} ly={140} />
        <Arrow x1={695} y1={130} x2={695} y2={148} />
        <Box x={785} y={150} w={90} h={60} title="Connector" sub="USB-C / RJ45 / M12" fill="var(--panel)" />
        <Arrow x1={750} y1={180} x2={783} y2={180} />
        <text x={830} y={235} textAnchor="middle" fontSize={9.5} fill="var(--muted)">to host PC</text>

        {/* I/O */}
        <Box x={640} y={250} w={235} h={60} title="Opto-isolated I/O" sub="trigger in (debounce, delay) · strobe out · GPIO" />
        <Arrow x1={638} y1={275} x2={567} y2={262} color="var(--info)" />

        {/* Clock + power */}
        <Box x={30} y={260} w={150} h={55} title="Oscillator + PLL" sub="ref clock → pixel / link clocks" fill="var(--panel)" />
        <Arrow x1={180} y1={287} x2={248} y2={287} color="var(--muted)" dashed />
        <Box x={30} y={345} w={200} h={90} title="Power tree" sub="PoE PD or VBUS / 12–24 V aux" fill="var(--panel)" />
        <text x={130} y={410} textAnchor="middle" fontSize={9} fill="var(--muted)">buck → digital core, DDR, I/O</text>
        <text x={130} y={423} textAnchor="middle" fontSize={9} fill="var(--muted)">low-noise LDO → sensor analog</text>
        <Box x={640} y={345} w={235} h={55} title="Status LED · temp sensors" sub="device temperature readout" fill="var(--panel)" />
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Simplified model of an industrial area-scan camera. Blue arrows are control paths, accent arrows the pixel data path. Real cameras merge or split these blocks differently (e.g. an SoC with a hard USB controller instead of an FPGA).
      </figcaption>
    </figure>
  );
}
