import { useState } from 'react';
import clsx from 'clsx';
import { Badge, Card, Segmented, Slider, Stat, TeX, TextInput, Toggle } from '@/components/ui';
import { decodeStream, encodeStream, encodeSymbol, isValidK, maxRunLength, splitCode, symbolName, type Rd } from '@/lib/sim/enc8b10b';
import { parseSymbols } from './parseSymbols';
import BitStrip from './BitStrip';

const rdTxt = (rd: Rd) => (rd < 0 ? 'RD−' : 'RD+');
const MAX_SYMBOLS = 32;

export default function Enc8b10bView({ embedded }: { embedded?: boolean }) {
  const [text, setText] = useState('K28.5 D21.5 00 FF F1 EB K23.7 4C');
  const [rd0, setRd0] = useState<'-1' | '1'>('-1');
  const [inject, setInject] = useState(false);
  const [flip, setFlip] = useState(12);
  const [look, setLook] = useState(0xbc);
  const [lookK, setLookK] = useState(true);

  const { symbols: all, error } = parseSymbols(text);
  const symbols = all.slice(0, MAX_SYMBOLS);
  const start = Number(rd0) as Rd;
  const enc = encodeStream(symbols, start);
  const stream = enc.map((e) => e.code).join('');
  const flipAt = inject && stream.length ? Math.min(flip, stream.length - 1) : -1;
  const rxStream = flipAt >= 0 ? stream.slice(0, flipAt) + (stream[flipAt] === '1' ? '0' : '1') + stream.slice(flipAt + 1) : stream;
  const rxCodes = enc.map((_, i) => rxStream.slice(i * 10, i * 10 + 10));
  const dec = decodeStream(rxCodes, start);
  const errors = dec.filter((d) => d.error).length;
  const mismatches = dec.filter((d, i) => d.byte !== symbols[i].byte || d.k !== !!symbols[i].k).length;
  const kOk = !lookK || isValidK(look);
  const lookM = kOk ? encodeSymbol(look, -1, lookK) : null;
  const lookP = kOk ? encodeSymbol(look, 1, lookK) : null;

  return (
    <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[300px_minmax(0,1fr)]')}>
      <Card title="Encoder input">
        <div className="grid gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-muted">
            Symbols (hex bytes, Dx.y, Kx.y)
            <TextInput value={text} onChange={(e) => setText(e.target.value)} className="font-mono" aria-invalid={!!error} />
            {error && <span className="text-bad">{error}</span>}
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">Initial running disparity</span>
            <Segmented label="Initial running disparity" value={rd0} onChange={setRd0} options={[{ value: '-1', label: 'RD− (−1)' }, { value: '1', label: 'RD+ (+1)' }]} />
          </div>
          <Toggle label="Flip one bit on the line" checked={inject} onChange={setInject} />
          {inject && <Slider label="Bit index in stream" value={Math.min(flip, Math.max(0, stream.length - 1))} onChange={setFlip} min={0} max={Math.max(0, stream.length - 1)} step={1} />}
          <div className="mt-2 border-t border-line pt-3">
            <div className="mb-2 text-xs font-semibold text-ink">Table lookup</div>
            <Slider label="Byte" value={look} onChange={setLook} min={0} max={255} step={1} format={(v) => `0x${v.toString(16).toUpperCase().padStart(2, '0')} = ${symbolName(v, lookK)}`} />
            <div className="mt-2">
              <Toggle label="Control (K) character" checked={lookK} onChange={setLookK} />
            </div>
            {lookM && lookP ? (
              <div className="mt-2 font-mono text-xs text-ink">
                <div>RD− : {splitCode(lookM.code)}</div>
                <div>RD+ : {splitCode(lookP.code)}</div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-bad">{symbolName(look, true)} is not one of the 12 legal K characters.</p>
            )}
          </div>
        </div>
      </Card>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {errors === 0 && mismatches === 0 && <Badge tone="ok">Decoded = input, no code violations</Badge>}
          {errors > 0 && <Badge tone="bad">{errors} code/disparity violation(s) detected</Badge>}
          {mismatches > 0 && <Badge tone="bad">{mismatches} symbol(s) decoded wrongly</Badge>}
          {mismatches > errors && <Badge tone="warn">Some errors are undetected by 8b/10b alone — a CRC is still needed</Badge>}
          {all.length > MAX_SYMBOLS && <Badge tone="warn">Showing first {MAX_SYMBOLS} symbols</Badge>}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Symbols" value={symbols.length} />
          <Stat label="Line bits" value={stream.length} hint="10 per byte (80 % efficiency)" />
          <Stat label="Max run length" value={maxRunLength(stream)} tone={maxRunLength(stream) <= 5 ? 'ok' : 'bad'} hint="≤ 5 guaranteed" />
          <Stat label="Final RD" value={enc.length ? rdTxt(enc[enc.length - 1].rdOut) : rdTxt(start)} />
        </div>
        <BitStrip stream={rxStream} flipAt={flipAt} start={start} />
        <Card title="Encode → decode">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  <th className="py-1.5 pr-2">#</th>
                  <th className="pr-2">Symbol</th>
                  <th className="pr-2">Byte</th>
                  <th className="pr-2">RD in</th>
                  <th className="pr-2">abcdei fghj</th>
                  <th className="pr-2">Disp.</th>
                  <th className="pr-2">RD out</th>
                  <th className="pr-2">Received</th>
                  <th>Decoded</th>
                </tr>
              </thead>
              <tbody className="font-mono text-ink">
                {enc.map((e, i) => {
                  const d = dec[i];
                  return (
                    <tr key={i} className={clsx('border-b border-line/60', d.error && 'bg-bad-soft/40')}>
                      <td className="py-1 pr-2 text-muted">{i}</td>
                      <td className={clsx('pr-2', e.k && 'text-info')}>{e.name}</td>
                      <td className="pr-2">{e.byte.toString(16).toUpperCase().padStart(2, '0')}</td>
                      <td className="pr-2">{rdTxt(e.rdIn)}</td>
                      <td className="pr-2">{splitCode(e.code)}</td>
                      <td className="pr-2">{e.disparity > 0 ? `+${e.disparity}` : e.disparity}</td>
                      <td className="pr-2">{rdTxt(e.rdOut)}</td>
                      <td className={clsx('pr-2', rxCodes[i] !== e.code && 'text-bad')}>{splitCode(rxCodes[i])}</td>
                      <td className={d.error ? 'text-bad' : d.byte !== e.byte ? 'text-warn' : 'text-ok'}>
                        {d.error ? (d.error === 'invalid-code' ? 'invalid code' : `${d.name} disparity error`) : d.name}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Rules">
          <div className="grid gap-1 text-sm text-ink sm:grid-cols-2">
            <TeX block>{String.raw`\underbrace{\text{HGF}}_{y\,\to\,4b}\ \underbrace{\text{EDCBA}}_{x\,\to\,6b}\ \Rightarrow\ \text{D}x.y \to \text{abcdei fghj}`}</TeX>
            <TeX block>{String.raw`\text{RD}_{out}=\begin{cases}+1 & \text{disp}>0\\-1 & \text{disp}<0\\\text{RD}_{in} & \text{disp}=0\end{cases}`}</TeX>
          </div>
          <p className="mt-2 text-xs text-muted">
            Each sub-block (6b, then 4b) uses the RD− or RD+ column depending on the current running disparity. D.x.A7 (0111/1000) replaces D.x.P7 for x = 17, 18, 20
            at RD− and x = 11, 13, 14 at RD+ to avoid five equal bits across the sub-block boundary. K28.1, K28.5 and K28.7 contain the comma 0011111/1100000 used
            for symbol alignment. The decoder flags codes outside the table and legal codes used at the wrong RD.
          </p>
        </Card>
      </div>
    </div>
  );
}
