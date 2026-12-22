import { useState } from 'react';
import clsx from 'clsx';
import { Badge, Button, Card, Segmented, Slider, Stat, TeX } from '@/components/ui';
import type { SimulationProps } from '../types';
import { hexBytes, idealSineSnrDb, quantize, sampleAndQuantize, toBin, toHex, unpackedLeBytes, waveformAt, type AdcConfig, type LsbConvention, type Rounding, type Waveform, type WaveformParams } from '@/lib/sim/adc';
import { fmt } from '@/lib/sim/common';
import AdcPlots from './AdcPlots';

const fmtV = (v: number) => (Math.abs(v) < 1e-3 && v !== 0 ? `${fmt(v * 1e6, 4)} µV` : Math.abs(v) < 1 && v !== 0 ? `${fmt(v * 1e3, 5)} mV` : `${fmt(v, 6)} V`);

export default function AdcSim({ embedded }: SimulationProps) {
  const [kind, setKind] = useState<Waveform>('dc');
  const [level, setLevel] = useState(1);
  const [amp, setAmp] = useState(0.9);
  const [cycles, setCycles] = useState(1);
  const [rampFrom, setRampFrom] = useState(0);
  const [rampTo, setRampTo] = useState(2);
  const [vref, setVref] = useState(2);
  const [bits, setBits] = useState(12);
  const [convention, setConvention] = useState<LsbConvention>('pow2');
  const [rounding, setRounding] = useState<Rounding>('floor');
  const [nSamples, setNSamples] = useState(40);
  const [probeT, setProbeT] = useState(0.25);

  const preset = () => {
    setKind('dc');
    setLevel(1);
    setVref(2);
    setBits(12);
    setConvention('pow2');
    setRounding('floor');
  };
  const cfg: AdcConfig = { vref, bits, convention, rounding };
  const wf: WaveformParams = { kind, level, amplitude: amp, rampFrom, rampTo, cycles };
  const samples = sampleAndQuantize(wf, cfg, nSamples);
  const dense = Array.from({ length: 301 }, (_, i) => ({ t: i / 300, vin: waveformAt(wf, i / 300) }));
  const vin = kind === 'dc' ? level : waveformAt(wf, probeT);
  const q = quantize(vin, cfg);
  const bytes = unpackedLeBytes(q.code, bits);
  const container = bits <= 8 ? `Mono8 (1 byte)` : bits <= 16 ? `Mono${bits} unpacked: 16-bit word, little-endian` : '32-bit word, little-endian';
  const vmax = vref * 1.25;

  return (
    <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[300px_minmax(0,1fr)]')}>
      <Card title="Controls">
        <div className={clsx('grid gap-3', embedded && 'sm:grid-cols-2 lg:grid-cols-3')}>
          <Button variant="primary" onClick={preset}>Preset: 1 V into 12-bit, Vref 2 V</Button>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">Input waveform</span>
            <Segmented label="Input waveform" value={kind} onChange={setKind} options={[{ value: 'dc', label: 'DC level' }, { value: 'sine', label: 'Sine' }, { value: 'ramp', label: 'Ramp' }]} />
          </div>
          <Slider label={kind === 'sine' ? 'Sine offset' : 'DC level Vin'} value={level} onChange={setLevel} min={-0.25 * vref} max={vmax} step={vref / 2000} format={(v) => fmt(v, 4)} unit="V" />
          {kind === 'sine' && (
            <>
              <Slider label="Sine amplitude" value={amp} onChange={setAmp} min={0} max={vref} step={vref / 1000} format={(v) => fmt(v, 4)} unit="V" />
              <Slider label="Cycles shown" value={cycles} onChange={setCycles} min={0.25} max={5} step={0.25} />
            </>
          )}
          {kind === 'ramp' && (
            <>
              <Slider label="Ramp start" value={rampFrom} onChange={setRampFrom} min={-0.25 * vref} max={vmax} step={vref / 1000} format={(v) => fmt(v, 4)} unit="V" />
              <Slider label="Ramp end" value={rampTo} onChange={setRampTo} min={-0.25 * vref} max={vmax} step={vref / 1000} format={(v) => fmt(v, 4)} unit="V" />
            </>
          )}
          {kind !== 'dc' && <Slider label="Probe time (code readout)" value={probeT} onChange={setProbeT} min={0} max={1} step={0.005} />}
          <Slider label="Reference Vref" value={vref} onChange={setVref} min={0.5} max={5} step={0.05} unit="V" />
          <Slider label="Resolution N" value={bits} onChange={setBits} min={1} max={16} step={1} unit="bit" />
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">LSB convention</span>
            <Segmented label="LSB convention" value={convention} onChange={setConvention} options={[{ value: 'pow2', label: 'Vref / 2ᴺ' }, { value: 'pow2m1', label: 'Vref / (2ᴺ−1)' }]} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">Rounding</span>
            <Segmented label="Rounding" value={rounding} onChange={setRounding} options={[{ value: 'floor', label: 'Floor (truncate)' }, { value: 'round', label: 'Round to nearest' }]} />
          </div>
          <Slider label="Samples in plot" value={nSamples} onChange={setNSamples} min={4} max={200} step={1} />
        </div>
      </Card>
      <div className="flex min-w-0 flex-col gap-4">
        <div className={clsx('grid gap-2', 'grid-cols-2 sm:grid-cols-4')}>
          <Stat label="Vin" value={fmtV(vin)} />
          <Stat label="LSB size" value={fmtV(q.lsb)} hint={`${2 ** bits} codes`} />
          <Stat label="Code (dec)" value={String(q.code)} tone={q.clipped ? 'bad' : 'accent'} />
          <Stat label="Code (hex)" value={toHex(q.code, bits)} />
          <Stat label="Reconstructed" value={fmtV(q.vq)} hint="code × LSB" />
          <Stat label="Error" value={fmt(q.error / q.lsb, 4)} unit="LSB" tone={q.clipped ? 'bad' : undefined} hint={fmtV(q.error)} />
          <Stat label="Max code" value={String(q.maxCode)} hint={`= ${fmtV(q.maxCode * q.lsb)}`} />
          <Stat label="Ideal sine SNR" value={fmt(idealSineSnrDb(bits), 4)} unit="dB" hint="6.02·N + 1.76" />
        </div>
        <Card title="Digital representation">
          <div className="flex flex-col gap-2 text-sm">
            {q.clipped && <Badge tone="bad">{q.clipped === 'high' ? 'Clipped high: Vin beyond full scale → max code' : 'Clipped low: Vin < 0 → code 0'}</Badge>}
            <div className="font-mono text-ink">
              binary <span className="text-accent">{toBin(q.code, bits).replace(/(?=(\d{4})+$)/g, ' ').trim()}</span>
            </div>
            <div className="text-ink">
              Stored as {container}: <span className="font-mono font-semibold text-accent">{hexBytes(bytes)}</span>
              <span className="text-muted"> (byte order in memory, low byte first)</span>
            </div>
            {bits > 8 && (
              <p className="text-xs text-muted">
                The {bits}-bit code occupies bits 0…{bits - 1} of a 16-bit word; bits {bits}…15 are zero. Little-endian: byte 0 = 0x{bytes[0].toString(16).toUpperCase().padStart(2, '0')}, byte 1 = 0x
                {bytes[1].toString(16).toUpperCase().padStart(2, '0')}.
              </p>
            )}
          </div>
        </Card>
        <Card title="Transfer: analogue input vs quantised output">
          <AdcPlots samples={samples} dense={dense} cfg={cfg} probeT={kind === 'dc' ? null : probeT} />
        </Card>
        <Card title="Model">
          <div className="grid gap-1 text-sm text-ink sm:grid-cols-2">
            <TeX block>{convention === 'pow2' ? String.raw`\mathrm{LSB}=\frac{V_{ref}}{2^{N}}` : String.raw`\mathrm{LSB}=\frac{V_{ref}}{2^{N}-1}`}</TeX>
            <TeX block>{rounding === 'floor' ? String.raw`\text{code}=\min\!\left(2^N-1,\ \max\!\left(0,\left\lfloor V_{in}/\mathrm{LSB}\right\rfloor\right)\right)` : String.raw`\text{code}=\min\!\left(2^N-1,\ \max\!\left(0,\operatorname{round}(V_{in}/\mathrm{LSB})\right)\right)`}</TeX>
            <TeX block>{String.raw`\sigma_q=\frac{\mathrm{LSB}}{\sqrt{12}},\qquad \mathrm{SNR}_{sine}\approx 6.02N+1.76\ \mathrm{dB}`}</TeX>
          </div>
        </Card>
      </div>
    </div>
  );
}
