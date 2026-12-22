import { useState } from 'react';
import clsx from 'clsx';
import { Badge, Card, Segmented, Slider, Stat, TeX, TextInput, Toggle } from '@/components/ui';
import { parseHex, SYNC_BITS, textToBytes, usbReceive, usbTransmit, type LineState } from '@/lib/sim/usb';
import { recoverClock } from '@/lib/sim/cdr';
import { hexBytes } from '@/lib/sim/adc';
import UsbWaveform from './UsbWaveform';

const MAX_BYTES = 24;
const OS = 8;

export default function UsbNrzi({ embedded }: { embedded?: boolean }) {
  const [mode, setMode] = useState<'hex' | 'text'>('hex');
  const [hex, setHex] = useState('FF 3C 00');
  const [text, setText] = useState('USB');
  const [sync, setSync] = useState(true);
  const [crc, setCrc] = useState(false);
  const [stuffing, setStuffing] = useState(true);
  const [offset, setOffset] = useState(1);
  const [jitter, setJitter] = useState(0.05);
  const [gain, setGain] = useState(0.5);
  const [inject, setInject] = useState(false);
  const [errAt, setErrAt] = useState(14);

  const parsed = mode === 'hex' ? parseHex(hex) : textToBytes(text);
  const payload = (parsed ?? []).slice(0, MAX_BYTES);
  const o = { sync, crc, stuffing };
  const tx = usbTransmit(payload, o);
  const errIdx = inject && tx.levels.length ? Math.min(errAt, tx.levels.length - 1) : null;
  const levels: LineState[] = tx.levels.map((l, i) => (i === errIdx ? (l === 'J' ? 'K' : 'J') : l));
  const cdr = recoverClock(levels, 'J', { os: OS, freqOffset: offset / 100, jitterUi: jitter, gain, seed: 7 });
  const rx = usbReceive(cdr.recovered, o);
  const match = rx.payload.length === payload.length && rx.payload.every((b, i) => b === payload[i]);
  const cdrErrors = cdr.recovered.filter((l, i) => l !== levels[i]).length + Math.max(0, levels.length - cdr.recovered.length);
  const detected = rx.violations.length > 0 || !rx.syncOk || rx.crcOk === false || rx.leftover !== 0;

  return (
    <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[300px_minmax(0,1fr)]')}>
      <Card title="Transmitter & receiver">
        <div className={clsx('grid gap-3', embedded && 'sm:grid-cols-2 lg:grid-cols-3')}>
          <Segmented label="Input format" value={mode} onChange={setMode} options={[{ value: 'hex', label: 'Hex bytes' }, { value: 'text', label: 'ASCII text' }]} />
          {mode === 'hex' ? (
            <label className="flex flex-col gap-1 text-xs font-medium text-muted">
              Payload bytes (hex)
              <TextInput value={hex} onChange={(e) => setHex(e.target.value)} aria-invalid={parsed === null} className="font-mono" />
              {parsed === null && <span className="text-bad">Enter pairs of hex digits, e.g. FF 3C 00</span>}
            </label>
          ) : (
            <label className="flex flex-col gap-1 text-xs font-medium text-muted">
              Payload text (UTF-8)
              <TextInput value={text} onChange={(e) => setText(e.target.value)} />
            </label>
          )}
          {(parsed?.length ?? 0) > MAX_BYTES && <span className="text-xs text-warn">Only the first {MAX_BYTES} bytes are shown.</span>}
          <Toggle label="Prepend SYNC (KJKJKJKK)" checked={sync} onChange={setSync} />
          <Toggle label="Append CRC16" checked={crc} onChange={setCrc} />
          <Toggle label="Bit stuffing" checked={stuffing} onChange={setStuffing} />
          <Slider label="TX clock offset" value={offset} onChange={setOffset} min={-5} max={5} step={0.1} unit="%" />
          <Slider label="Edge jitter (rms)" value={jitter} onChange={setJitter} min={0} max={0.3} step={0.01} unit="UI" />
          <Slider label="DPLL phase gain" value={gain} onChange={setGain} min={0} max={1} step={0.05} format={(v) => (v === 0 ? '0 (free-running)' : v.toFixed(2))} />
          <Toggle label="Inject a line error" checked={inject} onChange={setInject} />
          {inject && <Slider label="Flip level at UI #" value={Math.min(errAt, Math.max(0, tx.levels.length - 1))} onChange={setErrAt} min={0} max={Math.max(0, tx.levels.length - 1)} step={1} />}
        </div>
      </Card>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {match && !inject ? <Badge tone="ok">Recovered data = input</Badge> : match ? <Badge tone="warn">Data matches despite the error</Badge> : <Badge tone="bad">Recovered data differs</Badge>}
          {rx.violations.length > 0 && <Badge tone="bad">Bit-stuffing violation (7 consecutive 1s) at bit {rx.violations.join(', ')}</Badge>}
          {!rx.syncOk && <Badge tone="bad">SYNC pattern not found</Badge>}
          {rx.crcOk === true && <Badge tone="ok">CRC16 OK</Badge>}
          {rx.crcOk === false && <Badge tone="bad">CRC16 mismatch</Badge>}
          {rx.leftover !== 0 && <Badge tone="warn">{rx.leftover} trailing bits (not a whole byte)</Badge>}
          {!match && !detected && <Badge tone="bad">Undetected error — enable CRC16</Badge>}
          {cdrErrors > 0 && <Badge tone="bad">Clock recovery mis-sampled {cdrErrors} UI</Badge>}
        </div>
        <UsbWaveform levels={levels} lineBits={tx.lineBits} stuffed={new Set(tx.stuffed)} syncLen={sync ? SYNC_BITS.length : 0} errorIdx={errIdx} cdr={cdr} os={OS} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Payload" value={payload.length} unit="bytes" />
          <Stat label="Raw bits" value={tx.rawBits.length} hint={sync ? 'incl. 8 SYNC bits' : undefined} />
          <Stat label="Stuff bits" value={tx.stuffed.length} tone={tx.stuffed.length ? 'warn' : undefined} hint={`${((100 * tx.stuffed.length) / Math.max(1, tx.rawBits.length)).toFixed(1)} % overhead`} />
          <Stat label="Line UIs" value={tx.levels.length} />
        </div>
        <Card title="Receive path">
          <dl className="grid gap-x-4 gap-y-1.5 font-mono text-xs sm:grid-cols-[170px_minmax(0,1fr)]">
            <dt className="font-sans text-muted">Sampled line levels</dt>
            <dd className="break-all text-ink">{cdr.recovered.join('')}</dd>
            <dt className="font-sans text-muted">NRZI decoded (1 = no change)</dt>
            <dd className="break-all text-ink">{rx.nrziBits.join('')}</dd>
            <dt className="font-sans text-muted">After removing stuff bits</dt>
            <dd className="break-all text-ink">{rx.unstuffed.join('')} <span className="font-sans text-muted">({rx.removed.length} removed)</span></dd>
            <dt className="font-sans text-muted">Bytes (LSB-first)</dt>
            <dd className="text-ink">{hexBytes(rx.bytes) || '—'}</dd>
            <dt className="font-sans text-muted">Recovered payload</dt>
            <dd className={match ? 'text-ok' : 'text-bad'}>{hexBytes(rx.payload) || '—'}</dd>
            <dt className="font-sans text-muted">Sent payload</dt>
            <dd className="text-ink">{hexBytes(payload) || '—'}</dd>
          </dl>
        </Card>
        <Card title="Rules">
          <div className="grid gap-1 text-sm text-ink sm:grid-cols-2">
            <TeX block>{String.raw`\text{NRZI: } 0 \Rightarrow \text{toggle J/K},\quad 1 \Rightarrow \text{hold}`}</TeX>
            <TeX block>{String.raw`\text{after } 6\times 1 \Rightarrow \text{insert } 0 \;(\le 7\ \text{UI without an edge})`}</TeX>
          </div>
          <p className="mt-2 text-xs text-muted">
            Bytes are sent LSB first. The receiver has no clock wire: it oversamples ({OS}× here) and its DPLL re-centres the sampling point on every transition. Bit
            stuffing guarantees a transition at least every 7 UI, so a clock error of a few % cannot accumulate into a slip. Try 0xFF data with stuffing off and a 3 %
            offset. Real USB packets end with an SE0 EOP and use PID/CRC5/CRC16 fields — only the optional CRC16 is modelled.
          </p>
        </Card>
      </div>
    </div>
  );
}
