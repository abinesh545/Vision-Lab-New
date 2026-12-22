import { useMemo, useState } from 'react';
import { Button, Callout, Card, NumberField, SelectField, Stat, TeX } from '@/components/ui';
import { getPixelFormat } from '@/lib/pixelFormats';
import { bitOwnership, channelNames, encodeFrame, widthError } from '@/lib/image/raw';
import type { SimulationProps } from '../types';
import BitView from './BitView';
import ByteView from './ByteView';
import PixelGrid from './PixelGrid';
import { MEM_FORMATS, bytesPerPixel, defaultSamples, rescale } from './formats';
import { offsetFormula } from './offset';

export default function MemoryInspector({ embedded }: SimulationProps) {
  const [fmtId, setFmtId] = useState('Mono10p');
  const [w, setW] = useState(4);
  const [h, setH] = useState(4);
  const [align, setAlign] = useState(1);
  const [samples, setSamples] = useState(() => defaultSamples('Mono10p', 4, 4));
  const [sel, setSel] = useState(0);
  const [selByte, setSelByte] = useState<number | null>(null);
  const fmt = getPixelFormat(fmtId);
  const spp = fmt.channels;
  const names = channelNames(fmt);
  const mf = MEM_FORMATS.find((m) => m.id === fmtId)!;
  const err = widthError(fmtId, w);

  const changeFormat = (id: string) => {
    const nf = getPixelFormat(id);
    setSamples(nf.channels === spp ? rescale(samples, fmt.validBits, nf.validBits) : defaultSamples(id, w, h));
    setFmtId(id);
    setSelByte(null);
  };
  const changeSize = (nw: number, nh: number) => {
    setW(nw);
    setH(nh);
    setSamples(defaultSamples(fmtId, nw, nh));
    setSel(0);
    setSelByte(null);
  };

  const frame = useMemo(() => (err ? null : encodeFrame(samples, fmtId, w, h, align)), [err, samples, fmtId, w, h, align]);
  const map = useMemo(() => (err ? null : bitOwnership(fmtId, w, h, align)), [err, fmtId, w, h, align]);
  const px = sel % w, py = Math.floor(sel / w);
  const max = 2 ** fmt.validBits - 1;
  const bpp = bytesPerPixel(fmtId);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="col-span-2">
          <SelectField label="Pixel format" value={fmtId} onChange={changeFormat} options={MEM_FORMATS.map((m) => ({ value: m.id, label: m.label }))} />
        </div>
        <SelectField label="Width × height" value={`${w}x${h}`} onChange={(v) => changeSize(Number(v.split('x')[0]), Number(v.split('x')[1]))}
          options={['2x2', '3x2', '4x4', '5x3', '6x4', '8x4', '8x8'].map((s) => ({ value: s, label: s.replace('x', ' × ') }))} />
        <SelectField label="Row alignment (stride multiple)" value={String(align)} onChange={(v) => setAlign(Number(v))} options={[1, 4, 8, 16, 64].map((a) => ({ value: String(a), label: a === 1 ? '1 (no padding)' : `${a} bytes` }))} />
      </div>
      <Callout kind="verified-spec" title={`Convention: ${mf.label}`}>
        <p>{mf.convention}</p>
        <p>Manufacturer RAW layouts differ (bit order, MSB vs LSB alignment, line padding). Always check the camera/SDK documentation before decoding.</p>
      </Callout>
      {err && <p className="text-sm text-bad">{err} Choose a different size.</p>}

      {frame && map && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Stat label="Bits / pixel" value={fmt.bitsPerPixel} hint={`${fmt.validBits} valid bits per sample`} />
            <Stat label="Row data" value={frame.layout.continuous ? `${(w * fmt.bitsPerPixel) / 8}` : frame.layout.rowBytes} unit="B" />
            <Stat label="Stride" value={frame.layout.continuous ? '—' : frame.layout.stride} unit={frame.layout.continuous ? undefined : 'B'} hint={frame.layout.continuous ? 'continuous bit stream' : undefined} />
            <Stat label="Padding / row" value={frame.layout.continuous ? 0 : frame.layout.stride - frame.layout.rowBytes} unit="B" />
            <Stat label="Buffer total" value={frame.bytes.length} unit="B" hint={`payload ${(w * h * fmt.bitsPerPixel) / 8} B`} />
          </div>

          <div className={embedded ? 'space-y-4' : 'grid gap-4 xl:grid-cols-2'}>
            <Card title="Pixels (click to select)">
              <PixelGrid w={w} h={h} fmt={fmt} samples={samples} sel={sel} onSelect={(p) => { setSel(p); setSelByte(null); }} />
              <div className="mt-3 flex flex-wrap items-end gap-2">
                {names.map((n, c) => (
                  <div key={c} className="w-28">
                    <NumberField
                      label={`(${px},${py}) ${spp > 1 ? n : 'value'}`}
                      value={samples[sel * spp + c]}
                      min={0}
                      max={max}
                      step={1}
                      onChange={(v) => {
                        const num = Math.round(Number(v));
                        if (!Number.isFinite(num)) return;
                        const next = samples.slice();
                        next[sel * spp + c] = Math.min(max, Math.max(0, num));
                        setSamples(next);
                      }}
                    />
                  </div>
                ))}
                <Button size="sm" onClick={() => setSamples(samples.map(() => 0))}>All 0</Button>
                <Button size="sm" onClick={() => setSamples(samples.map(() => max))}>All max</Button>
                <Button size="sm" onClick={() => setSamples(defaultSamples(fmtId, w, h))}>Pattern</Button>
              </div>
            </Card>
            <Card title="Memory (hex bytes, offsets in decimal)">
              <ByteView bytes={frame.bytes} map={map} layout={frame.layout} w={w} h={h} selPixel={sel} selByte={selByte}
                onSelectByte={(i) => {
                  setSelByte(i);
                  const o = map[i].find((b) => b.s >= 0);
                  if (o) setSel(Math.floor(o.s / spp));
                }} />
              <p className="mt-2 text-[11px] text-muted">
                Colour = owning pixel (striped when a byte is shared), dashed amber = padding, blue ring = bytes of the selected pixel, “y” tag = row start.
              </p>
            </Card>
          </div>

          <Card title={`Where pixel (${px}, ${py}) lives`}>
            <div className="space-y-3">
              <TeX block>{offsetFormula(fmt, frame.layout, px, py, w)}</TeX>
              {bpp === null && <p className="text-xs text-muted">Packed format: a pixel does not start on a byte boundary in general, so the simple formula offset = y·stride + x·Bpp does not apply.</p>}
              {bpp !== null && bpp > 1 && (
                <p className="text-xs text-muted">
                  Endianness: multi-byte samples are little-endian here (low byte at the lower address). A big-endian reader would swap the two bytes and get a wrong value.
                </p>
              )}
              <BitView bytes={frame.bytes} map={map} spp={spp} w={w} selPixel={sel} names={names} />
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
