import { useState } from 'react';
import { Badge, Callout, Card, Segmented, Stat, TextInput } from '@/components/ui';
import { codingEfficiency, decode128b132b, encode128b132b, type BlockType } from '@/lib/sim/scrambler';
import { parseHex } from '@/lib/sim/usb';
import { hexBytes } from '@/lib/sim/adc';
import { maxRunLength } from '@/lib/sim/enc8b10b';

const bits = (bytes: number[]) => bytes.map((b) => b.toString(2).padStart(8, '0').split('').reverse().join('')).join('');

export default function Block132View() {
  const [text, setText] = useState(('00 '.repeat(16) + '41 '.repeat(8)).trim());
  const [type, setType] = useState<BlockType>('data');
  const parsed = parseHex(text);
  const bytes = (parsed ?? []).slice(0, 64);
  const blocks = encode128b132b(bytes, type);
  const dec = decode128b132b(blocks);
  const ok = dec.every((d, i) => d.type === type && d.payload.every((b, j) => b === blocks[i].payload[j]));
  return (
    <div className="flex flex-col gap-4">
      <Callout kind="simplified-model" title="Simplified 128b/132b illustration">
        USB 3.2 Gen 2 replaces 8b/10b with 128b/132b: a 4-bit block header plus 16 scrambled bytes. Scrambling with an LFSR (G(X) = X²³+X²¹+X¹⁶+X⁸+X⁵+X²+1)
        makes long runs statistically unlikely instead of impossible. Header values, LFSR seed and reset rules here are illustrative; SKP ordered sets, lane
        alignment and the real sync procedure are not modelled.
      </Callout>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
          Payload bytes (hex, up to 64) — long zero runs show the scrambler at work
          <TextInput value={text} onChange={(e) => setText(e.target.value)} className="font-mono" aria-invalid={parsed === null} />
          {parsed === null && <span className="text-bad">Enter pairs of hex digits</span>}
        </label>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted">Block type</span>
          <Segmented label="Block type" value={type} onChange={setType} options={[{ value: 'data', label: 'Data' }, { value: 'control', label: 'Control' }]} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Blocks" value={blocks.length} />
        <Stat label="128b/132b efficiency" value={(codingEfficiency(128, 132) * 100).toFixed(2)} unit="%" />
        <Stat label="8b/10b efficiency" value={(codingEfficiency(8, 10) * 100).toFixed(0)} unit="%" />
        <Stat label="Run length raw → scrambled" value={`${maxRunLength(bits(bytes)) || 0} → ${maxRunLength(blocks.map((b) => bits(b.scrambled)).join(''))}`} />
      </div>
      {ok ? <Badge tone="ok">Descrambled blocks equal the input</Badge> : <Badge tone="bad">Mismatch</Badge>}
      <div className="flex flex-col gap-3">
        {blocks.map((b, i) => (
          <Card key={i} title={`Block ${i}`}>
            <dl className="grid gap-x-4 gap-y-1 font-mono text-xs sm:grid-cols-[150px_minmax(0,1fr)]">
              <dt className="font-sans text-muted">Header (not scrambled)</dt>
              <dd className="text-info">{b.header} ({b.type})</dd>
              <dt className="font-sans text-muted">Payload</dt>
              <dd className="break-all text-ink">{hexBytes(b.payload)}</dd>
              <dt className="font-sans text-muted">Scrambled</dt>
              <dd className="break-all text-accent">{hexBytes(b.scrambled)}</dd>
              <dt className="font-sans text-muted">Descrambled</dt>
              <dd className="break-all text-ok">{hexBytes(dec[i].payload)}</dd>
            </dl>
          </Card>
        ))}
      </div>
    </div>
  );
}
