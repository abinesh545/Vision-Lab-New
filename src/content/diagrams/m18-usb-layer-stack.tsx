/**
 * Where a SuperSpeed USB camera signal is decoded: from copper to application buffer.
 */
const layers: { name: string; where: string; does: string; color: string }[] = [
  { name: 'Application', where: 'user process', does: 'image processing on a buffer pointer', color: 'var(--ok)' },
  { name: 'Camera SDK / GenTL consumer', where: 'user process', does: 'buffer pool, GenICam features, U3V leader/payload/trailer', color: 'var(--ok)' },
  { name: 'Client driver', where: 'kernel', does: 'WinUSB / vendor U3V driver / UVC (usbvideo, uvcvideo)', color: 'var(--info)' },
  { name: 'USB core / hub driver', where: 'kernel', does: 'enumeration, descriptors, URBs (Linux usbcore; Windows USBHUB3 + UCX)', color: 'var(--info)' },
  { name: 'xHCI host controller driver', where: 'kernel', does: 'builds TRBs on transfer rings, rings doorbells, services event ring', color: 'var(--info)' },
  { name: 'Host RAM (DMA target)', where: 'DRAM', does: 'xHC bus-masters payload directly into pinned buffers', color: 'var(--warn)' },
  { name: 'xHC protocol layer', where: 'host controller silicon', does: 'TP/DP/LMP handling, ACK/NRDY/ERDY, bursts, endpoint state', color: 'var(--accent)' },
  { name: 'Link layer', where: 'host controller silicon', does: 'framing, header CRC-16, DPP CRC-32, link credits, retry (LGOOD/LBAD)', color: 'var(--accent)' },
  { name: 'PHY: logical', where: 'host controller silicon', does: 'descramble (LFSR), 8b/10b or 128b/132b decode, symbol/block alignment', color: 'var(--accent)' },
  { name: 'PHY: electrical', where: 'host controller silicon', does: 'CTLE/DFE equaliser, CDR (PLL locks to edges), deserialiser', color: 'var(--accent)' },
  { name: 'Channel', where: 'cable + connectors + PCB', does: '90 Ω differential pairs, loss, crosstalk, reflections', color: 'var(--muted)' },
];

export default function M18UsbLayerStack() {
  const h = 34;
  const y0 = 20;
  return (
    <figure>
      <svg viewBox="0 0 860 440" className="w-full h-auto" role="img" aria-label="USB SuperSpeed receive path layer stack from cable through PHY, link layer, protocol layer, DMA into host RAM, drivers, SDK and application">
        {layers.map((l, i) => {
          const y = y0 + i * (h + 3);
          return (
            <g key={l.name}>
              <rect x={20} y={y} width={240} height={h} rx={5} fill="var(--panel-2)" stroke={l.color} strokeWidth={1.8} />
              <text x={30} y={y + 15} fontSize={11.5} fontWeight={600} fill="var(--ink)">{l.name}</text>
              <text x={30} y={y + 28} fontSize={9} fill="var(--muted)">{l.where}</text>
              <text x={275} y={y + 21} fontSize={10.5} fill="var(--ink)">{l.does}</text>
            </g>
          );
        })}
        <line x1={845} y1={y0 + 11 * (h + 3) - 10} x2={845} y2={y0 + 5} stroke="var(--accent)" strokeWidth={2.5} markerEnd="url(#m18-up)" />
        <defs>
          <marker id="m18-up" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
          </marker>
        </defs>
        <text x={835} y={230} fontSize={10} fill="var(--accent)" textAnchor="middle" transform="rotate(-90 835 230)">receive direction (camera → application)</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        The analogue waveform becomes bits inside the host-controller PHY; everything above the Host RAM layer (the hardware/software boundary) is software walking through memory the controller already wrote by DMA. Simplified model.
      </figcaption>
    </figure>
  );
}
