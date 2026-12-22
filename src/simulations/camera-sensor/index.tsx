import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Dices } from 'lucide-react';
import { Badge, Button, Card, Segmented, Slider, Stat, TeX } from '@/components/ui';
import type { SimulationProps } from '../types';
import { sensorModel, simulatePixels, type SensorParams } from '@/lib/sim/sensor';
import { fmt } from '@/lib/sim/common';
import StageFlow from './StageFlow';
import Histogram from './Histogram';

const N_PIXELS = 2000;
const BITS = ['8', '10', '12', '14', '16'] as const;
const log = (v: number) => Math.log10(v);
const pow = (v: number) => 10 ** v;

export default function CameraSensor({ embedded }: SimulationProps) {
  const [fluxLog, setFluxLog] = useState(log(5)); // photons / pixel / µs
  const [expLog, setExpLog] = useState(log(1000)); // µs
  const [qe, setQe] = useState(0.65);
  const [fwLog, setFwLog] = useState(log(10500));
  const [convGain, setConvGain] = useState(80);
  const [gain, setGain] = useState(1);
  const [readNoise, setReadNoise] = useState(2.4);
  const [dark, setDark] = useState(10);
  const [bits, setBits] = useState<(typeof BITS)[number]>('12');
  const [vref, setVref] = useState(1);
  const [seed, setSeed] = useState(1);

  const p: SensorParams = {
    photonFlux: pow(fluxLog),
    exposureUs: pow(expLog),
    qe,
    fullWell: Math.round(pow(fwLog)),
    convGainUv: convGain,
    analogGain: gain,
    readNoise,
    darkCurrent: dark,
    bits: Number(bits),
    vref,
  };
  const r = sensorModel(p);
  const key = JSON.stringify(p) + seed;
  const sim = useMemo(() => simulatePixels(p, N_PIXELS, seed), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const saturated = r.wellSaturated || r.adcSaturated;

  return (
    <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[300px_minmax(0,1fr)]')}>
      <Card title="Controls">
        <div className={clsx('grid gap-3', embedded && 'sm:grid-cols-2 lg:grid-cols-3')}>
          <Slider label="Photon flux" value={fluxLog} onChange={setFluxLog} min={-2} max={3} step={0.01} format={(v) => fmt(pow(v), 3)} unit="γ/px/µs" />
          <Slider label="Exposure time" value={expLog} onChange={setExpLog} min={0} max={6} step={0.01} format={(v) => fmt(pow(v), 3)} unit="µs" />
          <Slider label="Quantum efficiency η" value={qe} onChange={setQe} min={0.05} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}`} unit="%" />
          <Slider label="Full-well capacity" value={fwLog} onChange={setFwLog} min={3} max={5} step={0.01} format={(v) => fmt(Math.round(pow(v)), 4)} unit="e⁻" />
          <Slider label="Conversion gain" value={convGain} onChange={setConvGain} min={5} max={250} step={1} unit="µV/e⁻" />
          <Slider label="Analog gain" value={gain} onChange={setGain} min={1} max={16} step={0.1} format={(v) => `${v.toFixed(1)}× (${(20 * Math.log10(v)).toFixed(1)} dB)`} />
          <Slider label="Read noise σr" value={readNoise} onChange={setReadNoise} min={0} max={30} step={0.1} unit="e⁻" />
          <Slider label="Dark current" value={dark} onChange={setDark} min={0} max={5000} step={10} unit="e⁻/s" />
          <Slider label="ADC reference Vref" value={vref} onChange={setVref} min={0.1} max={3} step={0.05} unit="V" />
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">ADC bit depth</span>
            <Segmented label="ADC bit depth" value={bits} onChange={setBits} options={BITS.map((b) => ({ value: b, label: b }))} />
          </div>
          <Button onClick={() => setSeed((s) => s + 1)}>
            <Dices size={15} /> New noise realisation (seed {seed})
          </Button>
        </div>
      </Card>
      <div className="flex min-w-0 flex-col gap-4">
        <StageFlow p={p} r={r} />
        <div className="flex flex-wrap gap-2">
          {r.wellSaturated && <Badge tone="bad">Full well reached — pixel saturated</Badge>}
          {r.adcSaturated && <Badge tone="bad">ADC clipping (V ≥ Vref)</Badge>}
          {r.adcLimited && !r.adcSaturated && <Badge tone="warn">ADC range smaller than full well × gain: ADC clips first</Badge>}
          {!saturated && <Badge tone="ok">Linear range</Badge>}
          {r.ePerDn < 0.5 && <Badge tone="info">&lt; 0.5 e⁻/DN: gain higher than useful, extra DN carry no information</Badge>}
        </div>
        <div className={clsx('grid gap-2', embedded ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4')}>
          <Stat label="Shot noise √N" value={fmt(r.shotNoiseE, 4)} unit="e⁻" />
          <Stat label="Total noise σ" value={fmt(r.totalNoiseE, 4)} unit="e⁻" hint={`= ${fmt(r.totalNoiseE * r.systemGain, 3)} DN`} />
          <Stat label="SNR" value={saturated ? '—' : fmt(r.snrDb, 3)} unit={saturated ? '' : 'dB'} tone={saturated ? 'bad' : r.snrDb > 30 ? 'ok' : r.snrDb > 15 ? 'warn' : 'bad'} hint={saturated ? 'undefined at saturation' : `${fmt(r.snr, 4)} : 1`} />
          <Stat label="Dynamic range" value={fmt(r.dynamicRangeDb, 3)} unit="dB" hint="FW / σr" />
          <Stat label="Mean code" value={String(r.dn)} unit="DN" />
          <Stat label="Sim. mean ± σ" value={`${fmt(sim.mean, 4)} ± ${fmt(sim.std, 3)}`} unit="DN" hint={`${N_PIXELS} pixels`} />
          <Stat label="Clipped pixels" value={fmt(sim.clippedFraction * 100, 3)} unit="%" tone={sim.clippedFraction > 0 ? 'bad' : undefined} />
          <Stat label="System gain K" value={fmt(r.systemGain, 4)} unit="DN/e⁻" />
        </div>
        <Card title={`Histogram of ${N_PIXELS} identically lit pixels`}>
          <Histogram sim={sim} maxDn={r.maxDn} expMean={r.clippedE * r.systemGain} expStd={saturated ? 0 : r.totalNoiseE * r.systemGain} />
        </Card>
        <Card title="Linear model (EMVA 1288 notation)">
          <div className="grid gap-1 text-sm text-ink sm:grid-cols-2">
            <TeX block>{String.raw`\mu_e=\eta\,\mu_p,\qquad \mu_y=\mu_{y,dark}+K\,\eta\,\mu_p`}</TeX>
            <TeX block>{String.raw`\sigma_y^2=K^2\left(\sigma_d^2+\sigma_e^2\right)+\sigma_q^2,\quad \sigma_e^2=\mu_e`}</TeX>
            <TeX block>{String.raw`K=\frac{G_{conv}\,G_{analog}\,2^{N}}{V_{ref}}\ \tfrac{\text{DN}}{e^-}`}</TeX>
            <TeX block>{String.raw`\mathrm{SNR}=\frac{\eta\,\mu_p}{\sqrt{\sigma_d^2+\eta\mu_p+\sigma_q^2/K^2}}`}</TeX>
          </div>
          <p className="mt-2 text-xs text-muted">
            Here σ_d² = σ_r² + dark-current shot noise and σ_q² = 1/12 DN². Shot noise dominates once η·μp ≫ σ_r²; SNR then grows only with √signal
            (+3 dB per doubling of light).
          </p>
        </Card>
      </div>
    </div>
  );
}
