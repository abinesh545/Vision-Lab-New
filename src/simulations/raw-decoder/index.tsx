import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Badge, Callout, Card, NumberField, Segmented, SelectField, Toggle } from '@/components/ui';
import PixelCanvas from '@/components/playground/PixelCanvas';
import { getPixelFormat, toHex } from '@/lib/pixelFormats';
import { CFA_PATTERNS, type CfaPattern } from '@/lib/image/demosaic';
import { channelNames, decodeFrame, parseHex } from '@/lib/image/raw';
import type { SimulationProps } from '../types';
import CompareTable from './CompareTable';
import { DECODER_FORMATS, PRESETS } from './presets';
import { renderSamples, type BayerView } from './render';

const int = (s: string, min: number, max: number, fb: number) => {
  const n = Math.round(Number(s));
  return Number.isFinite(n) && s !== '' ? Math.min(max, Math.max(min, n)) : fb;
};

export default function RawDecoder({ embedded }: SimulationProps) {
  const p0 = PRESETS[0];
  const [presetId, setPresetId] = useState(p0.id);
  const [hex, setHex] = useState(p0.hex);
  const [width, setWidth] = useState(p0.width);
  const [height, setHeight] = useState(p0.height);
  const [format, setFormat] = useState(p0.format);
  const [stride, setStride] = useState(p0.stride);
  const [stretch, setStretch] = useState(false);
  const [bayerView, setBayerView] = useState<BayerView>('mosaic');
  const [pattern, setPattern] = useState<CfaPattern>('RGGB');
  const [showHexSamples, setShowHexSamples] = useState(false);

  const preset = PRESETS.find((p) => p.id === presetId);
  const parsed = useMemo(() => parseHex(hex), [hex]);
  const f = getPixelFormat(format);
  const res = useMemo(() => (parsed.error ? null : decodeFrame(parsed.bytes, format, width, height, stride)), [parsed, format, width, height, stride]);
  const rgba = useMemo(() => (res?.samples ? renderSamples(res.samples, f, width, height, { stretch, bayerView, pattern }) : null), [res, f, width, height, stretch, bayerView, pattern]);
  const spp = f.channels;
  const names = channelNames(f);
  const showRows = Math.min(height, 16), showCols = Math.min(width, 16);
  const fmtV = (v: number) => (showHexSamples ? toHex(v, Math.ceil(f.validBits / 4)) : String(v));

  const loadPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)!;
    setPresetId(id);
    setHex(p.hex);
    setWidth(p.width);
    setHeight(p.height);
    setFormat(p.format);
    setStride(p.stride);
    if (p.format.startsWith('Bayer')) setPattern('RGGB');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="col-span-2">
          <SelectField label="Preset" value={presetId} onChange={(id) => id && loadPreset(id)} options={[{ value: '', label: 'Custom (edited)' }, ...PRESETS.map((p) => ({ value: p.id, label: p.label }))]} />
        </div>
        <SelectField label="Pixel format" value={format} onChange={setFormat} options={DECODER_FORMATS.map((x) => ({ value: x, label: x }))} />
        <NumberField label="Width" value={width} min={1} max={256} step={1} unit="px" onChange={(v) => setWidth(int(v, 1, 256, width))} />
        <NumberField label="Height" value={height} min={1} max={256} step={1} unit="px" onChange={(v) => setHeight(int(v, 1, 256, height))} />
        <NumberField label="Stride (0 = tight)" value={stride} min={0} max={4096} step={1} unit="B" onChange={(v) => setStride(int(v, 0, 4096, stride))} />
      </div>
      {preset && <p className="text-xs text-muted">{preset.note}</p>}
      <p className="text-xs text-muted">{f.description}</p>

      <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-2')}>
        <Card title={`Byte buffer (hex) · ${parsed.bytes.length} bytes`}>
          <label htmlFor="raw-hex" className="sr-only">Hex bytes</label>
          <textarea
            id="raw-hex"
            value={hex}
            onChange={(e) => { setHex(e.target.value); setPresetId(''); }}
            spellCheck={false}
            rows={embedded ? 5 : 8}
            className="w-full rounded-md border border-line bg-panel p-2 font-mono text-xs text-ink focus:border-accent focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-muted">Hex bytes separated by spaces, commas or new lines; “0x” prefixes are accepted.</p>
          {parsed.error && <p className="text-sm text-bad">{parsed.error}</p>}
          {res?.errors.map((e) => <p key={e} className="text-sm text-bad">{e}</p>)}
          {res?.warnings.map((e) => <p key={e} className="text-sm text-warn">{e}</p>)}
          {res?.layout && !res.errors.length && (
            <div className="mt-2 flex flex-wrap gap-1">
              <Badge>{f.bitsPerPixel} bit/px</Badge>
              <Badge>{res.layout.continuous ? 'continuous bit stream' : `stride ${res.layout.stride} B (row data ${res.layout.rowBytes} B)`}</Badge>
              <Badge tone="info">{res.layout.totalBytes} B required</Badge>
            </div>
          )}
        </Card>
        <Card title="Rendered image">
          {rgba ? (
            <div className="space-y-2">
              <div className="mx-auto max-w-xs"><PixelCanvas rgba={rgba} width={width} height={height} label={`${width}×${height} ${format}`} /></div>
              <div className="flex flex-wrap items-center gap-3">
                <Toggle label="Stretch min…max" checked={stretch} onChange={setStretch} />
                {f.family === 'bayer' && (
                  <>
                    <Segmented label="Bayer view" value={bayerView} onChange={setBayerView} options={[{ value: 'mosaic', label: 'Mosaic' }, { value: 'gray', label: 'Gray' }, { value: 'demosaic', label: 'Demosaic' }]} />
                    <Segmented label="CFA pattern" value={pattern} onChange={setPattern} options={CFA_PATTERNS.map((c) => ({ value: c, label: c }))} />
                  </>
                )}
              </div>
              <p className="text-[11px] text-muted">{stretch ? 'Display maps the decoded min…max to 0…255.' : `Display maps 0…${2 ** f.validBits - 1} to 0…255.`}</p>
            </div>
          ) : (
            <p className="text-sm text-muted">Nothing to render until the buffer decodes without errors.</p>
          )}
        </Card>
      </div>

      {res?.samples && (
        <Card title="Decoded samples" actions={<Toggle label="Hex" checked={showHexSamples} onChange={setShowHexSamples} />}>
          <div className="overflow-x-auto">
            <table className="text-left font-mono text-[11px] tabular-nums">
              <thead className="text-muted">
                <tr>
                  <th className="pr-2 font-normal">y \ x</th>
                  {Array.from({ length: showCols }, (_, x) => <th key={x} className="px-1.5 font-normal">{x}</th>)}
                </tr>
              </thead>
              <tbody className="text-ink">
                {Array.from({ length: showRows }, (_, y) => (
                  <tr key={y} className="border-t border-line">
                    <th className="pr-2 font-normal text-muted">{y}</th>
                    {Array.from({ length: showCols }, (_, x) => {
                      const i = (y * width + x) * spp;
                      return (
                        <td key={x} className="whitespace-nowrap px-1.5 py-0.5">
                          {spp === 1 ? fmtV(res.samples![i]) : names.map((n, c) => `${n}${fmtV(res.samples![i + c])}`).join(' ')}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(width > 16 || height > 16) && <p className="mt-1 text-[11px] text-muted">Showing the top-left 16×16 samples.</p>}
        </Card>
      )}

      {!parsed.error && (
        <Card title="Same bytes, every format">
          <CompareTable bytes={parsed.bytes} width={width} height={height} stride={stride} current={format} onPick={setFormat} />
        </Card>
      )}
      <Callout kind="warning" title="Conventions differ">
        PFNC “p” formats pack LSB-first, MIPI CSI-2 stores the MSBs in whole bytes followed by a byte of collected LSBs, and GigE Vision legacy
        Mono12Packed uses yet another nibble order. 16-bit containers here are little-endian and LSB-aligned. Confirm with your camera's documentation.
      </Callout>
    </div>
  );
}
