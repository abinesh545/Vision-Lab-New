import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { AlertTriangle, Bookmark, BookmarkCheck, Download, History, RotateCcw, Save } from 'lucide-react';
import type { CalcInput, CalcOutput, CalcValues, CalculatorDef } from '@/calculators/types';
import { CalcValidationError } from '@/calculators/types';
import { Badge, Button, Card, CopyButton, NumberField, SelectField, TeX, Toggle, downloadText } from '@/components/ui';
import { grouped } from '@/lib/units';
import { useUser } from '@/lib/store/learning';
import { moduleTitle, modulePath } from '@/content/registry';

type RawValues = Record<string, string | boolean>;

function defaultsOf(def: CalculatorDef): RawValues {
  return Object.fromEntries(def.inputs.map((i) => [i.key, typeof i.default === 'boolean' ? i.default : String(i.default)]));
}

function toRaw(values: CalcValues): RawValues {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, typeof v === 'boolean' ? v : String(v)]));
}

export function visibleInputs(def: CalculatorDef, mode: string): CalcInput[] {
  return def.inputs.filter((i) => !i.modes || i.modes.includes(mode));
}

/** Parse and validate raw form values against input specs. Exported for tests. */
export function validateInputs(def: CalculatorDef, raw: RawValues, mode: string): { values: CalcValues; errors: Record<string, string> } {
  const values: CalcValues = {};
  const errors: Record<string, string> = {};
  for (const input of def.inputs) {
    const r = raw[input.key] ?? input.default;
    const visible = !input.modes || input.modes.includes(mode);
    if (input.type === 'boolean') {
      values[input.key] = Boolean(r);
      continue;
    }
    if (input.type === 'select') {
      values[input.key] = String(r);
      continue;
    }
    const s = String(r).trim();
    const n = Number(s);
    if (!visible) {
      values[input.key] = Number.isFinite(n) ? n : Number(input.default);
      continue;
    }
    if (s === '' || !Number.isFinite(n)) {
      errors[input.key] = 'Enter a valid number';
      continue;
    }
    if (input.integer && !Number.isInteger(n)) errors[input.key] = 'Must be a whole number';
    else if (input.min !== undefined && (input.exclusiveMin ? n <= input.min : n < input.min))
      errors[input.key] = input.exclusiveMin ? `Must be greater than ${input.min}` : `Minimum is ${input.min}`;
    else if (input.max !== undefined && n > input.max) errors[input.key] = `Maximum is ${input.max}`;
    values[input.key] = n;
  }
  return { values, errors };
}

export function formatResult(value: number | string, precision = 6) {
  return typeof value === 'number' ? grouped(value, precision) : value;
}

export function outputToText(def: CalculatorDef, mode: string, values: CalcValues, out: CalcOutput): string {
  const lines = [`VisionLab — ${def.title}${def.modes ? ` (${def.modes.find((m) => m.id === mode)?.label})` : ''}`, '', 'Inputs:'];
  for (const i of visibleInputs(def, mode)) lines.push(`  ${i.label}: ${values[i.key]}${i.unit ? ' ' + i.unit : ''}`);
  lines.push('', 'Results:');
  for (const r of out.results) lines.push(`  ${r.label}: ${formatResult(r.value, r.precision)}${r.unit ? ' ' + r.unit : ''}${r.kind && r.kind !== 'info' ? ` [${r.kind}]` : ''}`);
  if (out.steps.length) {
    lines.push('', 'Steps:');
    out.steps.forEach((s, k) => lines.push(`  ${k + 1}. ${s.label}${s.value ? ': ' + s.value : ''}`));
  }
  if (out.warnings?.length) lines.push('', 'Warnings:', ...out.warnings.map((w) => `  ! ${w}`));
  lines.push('', 'Assumptions:', ...def.assumptions.map((a) => `  - ${a}`));
  return lines.join('\n');
}

export function CalculatorView({ def, embedded = false, initialPreset, initialValues, initialMode }: {
  def: CalculatorDef;
  embedded?: boolean;
  initialPreset?: number;
  initialValues?: CalcValues;
  initialMode?: string;
}) {
  const firstMode = def.modes?.[0]?.id ?? 'default';
  const preset = initialPreset !== undefined ? def.presets[initialPreset] : undefined;
  const [mode, setMode] = useState<string>(initialMode ?? preset?.mode ?? firstMode);
  const [raw, setRaw] = useState<RawValues>(() => ({ ...defaultsOf(def), ...(preset ? toRaw(preset.values) : {}), ...(initialValues ? toRaw(initialValues) : {}) }));
  const [activePreset, setActivePreset] = useState<number | null>(initialPreset ?? null);
  const [showRef, setShowRef] = useState(!embedded);

  useEffect(() => {
    if (initialValues) setRaw({ ...defaultsOf(def), ...toRaw(initialValues) });
    if (initialMode) setMode(initialMode);
  }, [initialValues, initialMode, def]);

  const { values, errors } = useMemo(() => validateInputs(def, raw, mode), [def, raw, mode]);
  const { output, error } = useMemo(() => {
    if (Object.keys(errors).length) return { output: null, error: null };
    try {
      return { output: def.compute(values, mode), error: null };
    } catch (e) {
      if (e instanceof CalcValidationError) return { output: null, error: e };
      return { output: null, error: new CalcValidationError((e as Error).message) };
    }
  }, [def, values, errors, mode]);

  const fieldErrors = { ...errors, ...(error?.field ? { [error.field]: error.message } : {}) };
  const { addCalcHistory, saveCalc, toggleBookmark, bookmarks, savedCalcs, deleteSavedCalc } = useUser();
  const bookmarked = bookmarks.some((b) => b.id === `calc:${def.id}`);
  const headline = output?.results.find((r) => r.highlight) ?? output?.results[0];
  const summary = headline ? `${headline.label}: ${formatResult(headline.value, headline.precision)}${headline.unit ? ' ' + headline.unit : ''}` : '';
  const mySaved = savedCalcs.filter((c) => c.calcId === def.id);

  const set = (k: string, v: string | boolean) => {
    setRaw((r) => ({ ...r, [k]: v }));
    setActivePreset(null);
  };
  const applyPreset = (idx: number) => {
    const p = def.presets[idx];
    setRaw({ ...defaultsOf(def), ...toRaw(p.values) });
    if (p.mode) setMode(p.mode);
    setActivePreset(idx);
  };

  const exportJson = () =>
    downloadText(
      `visionlab-${def.id}.json`,
      JSON.stringify({ calculator: def.id, title: def.title, mode, inputs: values, results: output?.results, steps: output?.steps, warnings: output?.warnings, assumptions: def.assumptions, exportedAt: new Date().toISOString() }, null, 2),
    );
  const exportCsv = () => {
    if (!output) return;
    const rows = [['section', 'name', 'value', 'unit', 'kind']];
    for (const i of visibleInputs(def, mode)) rows.push(['input', i.label, String(values[i.key]), i.unit ?? '', '']);
    for (const r of output.results) rows.push(['result', r.label, String(r.value), r.unit ?? '', r.kind ?? '']);
    downloadText(`visionlab-${def.id}.csv`, rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
  };

  const formula = def.modeFormulas?.[mode] ?? def.formula;

  return (
    <div className={clsx('grid gap-4', !embedded && 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]')} data-testid={`calc-${def.id}`}>
      <div className="flex min-w-0 flex-col gap-4">
        <Card
          title={embedded ? <span>Calculator · {def.title}</span> : 'Inputs'}
          actions={
            embedded ? (
              <Link to={`/calculators/${def.id}`} className="no-print text-xs text-accent hover:underline">
                Open in lab →
              </Link>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => { setRaw(defaultsOf(def)); setActivePreset(null); setMode(firstMode); }}>
                <RotateCcw size={13} /> Reset
              </Button>
            )
          }
        >
          {def.modes && def.modes.length > 1 && (
            <div className="mb-4">
              <div className="mb-1.5 text-xs font-medium text-muted">Solve for</div>
              <div role="radiogroup" aria-label="Calculation mode" className="flex flex-wrap gap-1.5">
                {def.modes.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={mode === m.id}
                    onClick={() => setMode(m.id)}
                    title={m.description}
                    className={clsx('rounded-md border px-2.5 py-1 text-xs font-medium', mode === m.id ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:text-ink')}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {def.presets.length > 0 && (
            <div className="mb-4">
              <div className="mb-1.5 text-xs font-medium text-muted">Practical presets</div>
              <div className="flex flex-wrap gap-1.5">
                {def.presets.map((p, idx) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => applyPreset(idx)}
                    title={p.description}
                    data-testid="calc-preset"
                    className={clsx('rounded-md border px-2.5 py-1 text-xs', activePreset === idx ? 'border-accent bg-accent-soft text-accent' : 'border-line text-ink hover:bg-panel-2')}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
              {activePreset !== null && def.presets[activePreset].description && <p className="mt-2 text-xs text-muted">{def.presets[activePreset].description}</p>}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {visibleInputs(def, mode).map((i) =>
              i.type === 'select' ? (
                <SelectField key={i.key} label={i.label} value={String(raw[i.key])} onChange={(v) => set(i.key, v)} options={i.options ?? []} hint={i.help} />
              ) : i.type === 'boolean' ? (
                <div key={i.key} className="flex items-end pb-2">
                  <Toggle label={i.label} checked={Boolean(raw[i.key])} onChange={(v) => set(i.key, v)} />
                </div>
              ) : (
                <NumberField
                  key={i.key}
                  label={i.label}
                  unit={i.unit}
                  value={String(raw[i.key])}
                  onChange={(v) => set(i.key, v)}
                  min={i.min}
                  max={i.max}
                  step={i.step}
                  hint={i.help}
                  error={fieldErrors[i.key]}
                />
              ),
            )}
          </div>
        </Card>

        {!embedded && mySaved.length > 0 && (
          <Card title="Saved configurations">
            <ul className="divide-y divide-line text-sm">
              {mySaved.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-1.5">
                  <button type="button" className="min-w-0 truncate text-left text-accent hover:underline" onClick={() => { setRaw({ ...defaultsOf(def), ...toRaw(c.values) }); setMode(c.mode); setActivePreset(null); }}>
                    {c.name}
                  </button>
                  <span className="hidden truncate text-xs text-muted sm:block">{c.summary}</span>
                  <Button size="sm" variant="ghost" onClick={() => deleteSavedCalc(c.id)} aria-label={`Delete ${c.name}`}>
                    Delete
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <Card
          title="Results"
          actions={
            output && (
              <div className="no-print flex flex-wrap gap-1.5">
                <CopyButton text={() => outputToText(def, mode, values, output)} />
                {!embedded && (
                  <>
                    <Button size="sm" onClick={exportJson} title="Export JSON"><Download size={13} /> JSON</Button>
                    <Button size="sm" onClick={exportCsv} title="Export CSV"><Download size={13} /> CSV</Button>
                  </>
                )}
              </div>
            )
          }
        >
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {error.message}
            </div>
          )}
          {!output && !error && <p className="text-sm text-muted">Correct the highlighted inputs to see results.</p>}
          {output && (
            <div className="flex flex-col gap-4">
              <div className="grid gap-2 sm:grid-cols-2" aria-live="polite">
                {output.results.map((r) => (
                  <div key={r.label} className={clsx('rounded-md border px-3 py-2', r.highlight ? 'border-accent/50 bg-accent-soft/40' : 'border-line bg-panel-2/40')}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-muted">{r.label}</span>
                      {r.kind === 'theoretical' && <Badge tone="accent">theoretical</Badge>}
                      {r.kind === 'practical' && <Badge tone="warn">practical</Badge>}
                    </div>
                    <div className="mt-0.5 break-all font-mono text-base font-semibold tabular-nums text-ink" data-testid="calc-result">
                      {formatResult(r.value, r.precision)}
                      {r.unit && <span className="ml-1 text-xs font-normal text-muted">{r.unit}</span>}
                    </div>
                  </div>
                ))}
              </div>
              {output.warnings && output.warnings.length > 0 && (
                <ul className="space-y-1">
                  {output.warnings.map((w) => (
                    <li key={w} className="flex items-start gap-2 rounded-md bg-warn-soft px-3 py-1.5 text-xs text-warn">
                      <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {w}
                    </li>
                  ))}
                </ul>
              )}
              {output.steps.length > 0 && (
                <details open={!embedded} className="group">
                  <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-muted">Intermediate steps</summary>
                  <ol className="mt-2 space-y-2">
                    {output.steps.map((s, k) => (
                      <li key={k} className="rounded-md border border-line px-3 py-2 text-sm">
                        <div className="text-xs text-muted">
                          {k + 1}. {s.label}
                        </div>
                        {s.latex && <TeX block>{s.latex}</TeX>}
                        {s.value && !s.latex && <div className="font-mono text-sm text-ink">{s.value}</div>}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
              {!embedded && (
                <div className="no-print flex flex-wrap gap-2 border-t border-line pt-3">
                  <Button size="sm" onClick={() => addCalcHistory({ calcId: def.id, title: def.title, mode, values, summary })}>
                    <History size={13} /> Log to history
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      const name = window.prompt('Name this configuration', `${def.title} — ${summary}`);
                      if (name) saveCalc({ calcId: def.id, title: def.title, mode, values, summary, name });
                    }}
                  >
                    <Save size={13} /> Save configuration
                  </Button>
                  <Button size="sm" onClick={() => toggleBookmark({ id: `calc:${def.id}`, type: 'calculator', path: `/calculators/${def.id}`, title: def.title })}>
                    {bookmarked ? <BookmarkCheck size={13} /> : <Bookmark size={13} />} {bookmarked ? 'Bookmarked' : 'Bookmark'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>

        <Card
          title="Formula & assumptions"
          actions={embedded && <Button size="sm" variant="ghost" onClick={() => setShowRef((v) => !v)}>{showRef ? 'Hide' : 'Show'}</Button>}
        >
          <TeX block>{formula}</TeX>
          {showRef && (
            <div className="mt-3 space-y-4 text-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-muted">
                    <tr>
                      <th className="py-1 pr-3 font-medium">Symbol</th>
                      <th className="py-1 pr-3 font-medium">Meaning</th>
                      <th className="py-1 font-medium">Unit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {def.variables.map((v) => (
                      <tr key={v.symbol}>
                        <td className="py-1.5 pr-3"><TeX>{v.latex ?? v.symbol}</TeX></td>
                        <td className="py-1.5 pr-3 text-ink">{v.description}</td>
                        <td className="py-1.5 font-mono text-muted">{v.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Assumptions</div>
                <ul className="list-disc space-y-1 pl-5 text-ink">
                  {def.assumptions.map((a) => <li key={a}>{a}</li>)}
                </ul>
              </div>
              {def.practicalNotes && def.practicalNotes.length > 0 && (
                <div>
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Theoretical vs practical</div>
                  <ul className="list-disc space-y-1 pl-5 text-ink">
                    {def.practicalNotes.map((a) => <li key={a}>{a}</li>)}
                  </ul>
                </div>
              )}
              {def.relatedModules && def.relatedModules.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-muted">Related chapters:</span>
                  {def.relatedModules.map((m) => (
                    <Link key={m} to={modulePath(m)} className="text-accent underline">{moduleTitle(m)}</Link>
                  ))}
                </div>
              )}
              {def.references && def.references.length > 0 && (
                <div className="text-xs">
                  <div className="mb-1 font-semibold uppercase tracking-wide text-muted">References</div>
                  <ul className="space-y-0.5">
                    {def.references.map((r) => (
                      <li key={r.title}>{r.url ? <a className="text-accent underline" href={r.url} target="_blank" rel="noreferrer">{r.title}</a> : r.title}{r.source ? ` — ${r.source}` : ''}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
