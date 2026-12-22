import { Button, Segmented, SelectField, Slider, Toggle } from '@/components/ui';
import { CFA_PATTERNS, DEMOSAIC_LABELS, type CfaPattern, type DemosaicMethod } from '@/lib/image/demosaic';
import { DEFAULT_CCM, ILLUMINANTS, VIGNETTE_K, type IspParams } from './model';

type Set = <K extends keyof IspParams>(k: K, v: IspParams[K]) => void;

function Group({ title, toggle, children }: { title: string; toggle?: { checked: boolean; onChange: (v: boolean) => void }; children?: React.ReactNode }) {
  return (
    <fieldset className="space-y-2 rounded-md border border-line p-3">
      <legend className="px-1 text-xs font-semibold text-ink">{title}</legend>
      {toggle && <Toggle label="Enabled" checked={toggle.checked} onChange={toggle.onChange} />}
      {(!toggle || toggle.checked) && children}
    </fieldset>
  );
}

export function CaptureControls({ p, set }: { p: IspParams; set: Set }) {
  return (
    <Group title="Scene & sensor (simulated capture)">
      <div className="grid grid-cols-2 gap-2">
        <SelectField label="Illuminant" value={p.illuminant} onChange={(v) => set('illuminant', v as IspParams['illuminant'])} options={Object.entries(ILLUMINANTS).map(([k, v]) => ({ value: k, label: v.label }))} />
        <SelectField label="CFA pattern" value={p.pattern} onChange={(v) => set('pattern', v as CfaPattern)} options={CFA_PATTERNS.map((c) => ({ value: c, label: c }))} />
      </div>
      <Slider label="Read noise" min={0} max={80} value={p.noise} onChange={(v) => set('noise', v)} unit="DN" />
      <Toggle label="Inject hot / dead pixels (0.2 %)" checked={p.injectHot} onChange={(v) => set('injectHot', v)} />
      <Toggle label={`Inject vignetting (k = ${VIGNETTE_K})`} checked={p.injectVignette} onChange={(v) => set('injectVignette', v)} />
    </Group>
  );
}

export function StageControls({ p, set }: { p: IspParams; set: Set }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Group title="1 · Black level" toggle={{ checked: p.black, onChange: (v) => set('black', v) }} />
      <Group title="2 · Defective pixels" toggle={{ checked: p.dpc, onChange: (v) => set('dpc', v) }} />
      <Group title="3 · Lens shading" toggle={{ checked: p.lsc, onChange: (v) => set('lsc', v) }}>
        <Slider label="Calibrated k" min={0} max={0.8} step={0.01} value={p.lscK} onChange={(v) => set('lscK', v)} />
      </Group>
      <Group title="4 · White balance" toggle={{ checked: p.wb, onChange: (v) => set('wb', v) }}>
        <Segmented label="WB mode" value={p.wbMode} onChange={(v) => set('wbMode', v)} options={[{ value: 'auto', label: 'Grey world' }, { value: 'manual', label: 'Manual' }]} />
        {p.wbMode === 'manual' && (
          <>
            <Slider label="R gain" min={0.3} max={4} step={0.01} value={p.gainR} onChange={(v) => set('gainR', v)} />
            <Slider label="B gain" min={0.3} max={4} step={0.01} value={p.gainB} onChange={(v) => set('gainB', v)} />
          </>
        )}
      </Group>
      <Group title="5 · Demosaic">
        <SelectField label="Method" value={p.method} onChange={(v) => set('method', v as DemosaicMethod)} options={(Object.keys(DEMOSAIC_LABELS) as DemosaicMethod[]).map((m) => ({ value: m, label: DEMOSAIC_LABELS[m] }))} />
      </Group>
      <Group title="6 · Colour correction matrix" toggle={{ checked: p.ccm, onChange: (v) => set('ccm', v) }}>
        <CcmEditor m={p.ccmM} onChange={(m) => set('ccmM', m)} />
      </Group>
      <Group title="7 · Gamma">
        <Segmented label="Gamma" value={p.gamma} onChange={(v) => set('gamma', v)} options={[{ value: 'srgb', label: 'sRGB' }, { value: 'linear', label: 'Linear' }, { value: 'custom', label: 'Custom' }]} />
        {p.gamma === 'custom' && <Slider label="γ" min={1} max={3.5} step={0.05} value={p.gammaValue} onChange={(v) => set('gammaValue', v)} />}
      </Group>
      <Group title="8 · Noise reduction" toggle={{ checked: p.nr, onChange: (v) => set('nr', v) }}>
        <Slider label="σ" min={0.3} max={3} step={0.1} value={p.nrSigma} onChange={(v) => set('nrSigma', v)} unit="px" />
      </Group>
      <Group title="9 · Sharpening" toggle={{ checked: p.sharpen, onChange: (v) => set('sharpen', v) }}>
        <Slider label="Amount" min={0} max={3} step={0.05} value={p.sharpAmount} onChange={(v) => set('sharpAmount', v)} />
        <Slider label="Radius σ" min={0.5} max={3} step={0.1} value={p.sharpSigma} onChange={(v) => set('sharpSigma', v)} unit="px" />
      </Group>
    </div>
  );
}

function CcmEditor({ m, onChange }: { m: number[]; onChange: (m: number[]) => void }) {
  const rowSums = [0, 1, 2].map((r) => m[3 * r] + m[3 * r + 1] + m[3 * r + 2]);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[auto_repeat(3,minmax(0,1fr))_auto] items-center gap-1 text-xs">
        <span />
        {['R', 'G', 'B'].map((c) => (
          <span key={c} className="text-center text-muted">
            ×{c}
          </span>
        ))}
        <span className="text-muted">Σ</span>
        {[0, 1, 2].map((r) => (
          <div key={r} className="contents">
            <span className="text-muted">{['R′', 'G′', 'B′'][r]}</span>
            {[0, 1, 2].map((c) => (
              <input
                key={c}
                type="number"
                step={0.05}
                aria-label={`CCM row ${r + 1} column ${c + 1}`}
                value={m[3 * r + c]}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isFinite(v)) return;
                  const n = m.slice();
                  n[3 * r + c] = v;
                  onChange(n);
                }}
                className="h-8 w-full rounded border border-line bg-panel px-1 text-center font-mono text-xs text-ink"
              />
            ))}
            <span className={Math.abs(rowSums[r] - 1) > 0.005 ? 'font-mono text-warn' : 'font-mono text-muted'}>{rowSums[r].toFixed(2)}</span>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted">Rows summing to 1 keep neutral greys neutral.</p>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => onChange(DEFAULT_CCM.slice())}>
          Calibrated
        </Button>
        <Button size="sm" onClick={() => onChange([1, 0, 0, 0, 1, 0, 0, 0, 1])}>
          Identity
        </Button>
      </div>
    </div>
  );
}
