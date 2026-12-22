import { useId, useMemo, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from 'react';
import clsx from 'clsx';
import katex from 'katex';
import { Check, Copy } from 'lucide-react';
import type { Verification } from '@/content/types';

/* ---------------------------------------------------------------- Layout */

export function Card({ title, actions, children, className, bodyClassName, id }: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section id={id} className={clsx('rounded-lg border border-line bg-panel', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          {title && <h3 className="text-sm font-semibold text-ink">{title}</h3>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={clsx('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, eyebrow, actions }: { title: ReactNode; subtitle?: ReactNode; eyebrow?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-xs font-medium uppercase tracking-wider text-accent">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[1.7rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-3xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* --------------------------------------------------------------- Buttons */

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export function Button({ variant = 'secondary', size = 'md', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      {...props}
      className={clsx(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-9 px-3.5 text-sm',
        variant === 'primary' && 'bg-accent text-accent-ink hover:opacity-90',
        variant === 'secondary' && 'border border-line bg-panel text-ink hover:bg-panel-2',
        variant === 'ghost' && 'text-muted hover:bg-panel-2 hover:text-ink',
        variant === 'danger' && 'border border-bad/40 bg-bad-soft text-bad hover:opacity-90',
        className,
      )}
    />
  );
}

export function IconButton({ label, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={clsx('inline-flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-panel-2 hover:text-ink', className)}
    />
  );
}

export function CopyButton({ text, label = 'Copy', size = 'sm' }: { text: string | (() => string); label?: string; size?: 'sm' | 'md' }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      size={size}
      onClick={async () => {
        const value = typeof text === 'function' ? text() : text;
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = value;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}
      {done ? 'Copied' : label}
    </Button>
  );
}

/* ---------------------------------------------------------------- Badges */

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'ok' | 'warn' | 'bad' | 'info'; className?: string }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium leading-none',
        tone === 'neutral' && 'bg-panel-2 text-muted',
        tone === 'accent' && 'bg-accent-soft text-accent',
        tone === 'ok' && 'bg-ok-soft text-ok',
        tone === 'warn' && 'bg-warn-soft text-warn',
        tone === 'bad' && 'bg-bad-soft text-bad',
        tone === 'info' && 'bg-info-soft text-info',
        className,
      )}
    >
      {children}
    </span>
  );
}

export const VERIFICATION_LABELS: Record<Verification, { label: string; tone: 'ok' | 'accent' | 'info' | 'warn' | 'neutral' }> = {
  'verified-spec': { label: 'Verified spec', tone: 'ok' },
  principle: { label: 'Engineering principle', tone: 'accent' },
  'simplified-model': { label: 'Simplified model', tone: 'info' },
  calculated: { label: 'Calculated', tone: 'accent' },
  assumption: { label: 'Assumption', tone: 'warn' },
  estimate: { label: 'Estimate', tone: 'warn' },
  measured: { label: 'Measured', tone: 'ok' },
};

export function VerificationBadge({ kind }: { kind: Verification }) {
  const v = VERIFICATION_LABELS[kind];
  return <Badge tone={v.tone}>{v.label}</Badge>;
}

/* ------------------------------------------------------------------ Math */

export function TeX({ children, block = false, className }: { children: string; block?: boolean; className?: string }) {
  const html = useMemo(() => katex.renderToString(children, { displayMode: block, throwOnError: false, strict: 'ignore' }), [children, block]);
  return block ? (
    <div tabIndex={0} role="math" aria-label={children} className={clsx('overflow-x-auto py-1', className)} dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
  );
}

/* ---------------------------------------------------------------- Inputs */

export function Field({ label, hint, error, children, htmlFor }: { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-xs font-medium text-muted">
        {label}
      </label>
      {children}
      {error ? <p className="text-xs text-bad">{error}</p> : hint ? <p className="text-[11px] text-muted">{hint}</p> : null}
    </div>
  );
}

const inputCls = 'h-9 w-full rounded-md border border-line bg-panel px-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none';

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(inputCls, props.className)} />;
}

export function NumberField({ label, value, onChange, unit, min, max, step, hint, error, id }: {
  label: ReactNode;
  value: number | string;
  onChange: (v: string) => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  hint?: ReactNode;
  error?: string;
  id?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Field label={label} hint={hint} error={error} htmlFor={fid}>
      <div className="relative">
        <input
          id={fid}
          type="number"
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          step={step ?? 'any'}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          className={clsx(inputCls, 'font-mono tabular-nums', unit && 'pr-14', error && 'border-bad')}
        />
        {unit && <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted">{unit}</span>}
      </div>
    </Field>
  );
}

export function SelectField({ label, value, onChange, options, hint, id }: {
  label: ReactNode;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  hint?: ReactNode;
  id?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Field label={label} hint={hint} htmlFor={fid}>
      <select id={fid} value={value} onChange={(e) => onChange(e.target.value)} className={clsx(inputCls, 'pr-8')}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Labelled range slider with numeric readout. Used heavily by simulations. */
export function Slider({ label, value, onChange, min, max, step = 1, unit, format, id }: {
  label: ReactNode;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  format?: (v: number) => string;
  id?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={fid} className="text-xs font-medium text-muted">
          {label}
        </label>
        <span className="font-mono text-xs tabular-nums text-ink">
          {format ? format(value) : value}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        id={fid}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--accent)]"
      />
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
      {label}
    </label>
  );
}

/** Segmented control. */
export function Segmented<T extends string>({ value, onChange, options, label }: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  label?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-md border border-line bg-panel-2 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'rounded px-2.5 py-1 text-xs font-medium transition-colors',
            value === o.value ? 'bg-panel text-ink shadow-sm' : 'text-muted hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={clsx(
            '-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors',
            value === t.id ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- Output */

export function Stat({ label, value, unit, tone, hint }: { label: ReactNode; value: ReactNode; unit?: string; tone?: 'ok' | 'warn' | 'bad' | 'accent'; hint?: ReactNode }) {
  return (
    <div className="rounded-md border border-line bg-panel-2/50 px-3 py-2">
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</div>
      <div
        className={clsx(
          'mt-0.5 font-mono text-lg font-semibold tabular-nums',
          tone === 'ok' && 'text-ok',
          tone === 'warn' && 'text-warn',
          tone === 'bad' && 'text-bad',
          tone === 'accent' && 'text-accent',
          !tone && 'text-ink',
        )}
      >
        {value}
        {unit && <span className="ml-1 text-xs font-normal text-muted">{unit}</span>}
      </div>
      {hint && <div className="mt-0.5 text-[11px] text-muted">{hint}</div>}
    </div>
  );
}

export function ProgressBar({ value, className, label }: { value: number; className?: string; label?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={clsx('h-1.5 w-full overflow-hidden rounded-full bg-panel-2', className)}
    >
      <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

export type CalloutKind = 'note' | 'tip' | 'warning' | 'misconception' | 'example' | Verification;

export function Callout({ kind = 'note', title, children }: { kind?: CalloutKind; title?: ReactNode; children: ReactNode }) {
  const map: Record<CalloutKind, { tone: string; label: string }> = {
    note: { tone: 'border-accent bg-accent-soft/40', label: 'Note' },
    tip: { tone: 'border-ok bg-ok-soft/50', label: 'Engineering tip' },
    warning: { tone: 'border-warn bg-warn-soft/60', label: 'Caution' },
    misconception: { tone: 'border-bad bg-bad-soft/50', label: 'Common misconception' },
    example: { tone: 'border-info bg-info-soft/50', label: 'Worked example' },
    'verified-spec': { tone: 'border-ok bg-ok-soft/50', label: 'Verified manufacturer specification' },
    principle: { tone: 'border-accent bg-accent-soft/40', label: 'Engineering principle' },
    'simplified-model': { tone: 'border-info bg-info-soft/50', label: 'Simplified educational model' },
    calculated: { tone: 'border-accent bg-accent-soft/40', label: 'Calculated value' },
    assumption: { tone: 'border-warn bg-warn-soft/60', label: 'Assumption' },
    estimate: { tone: 'border-warn bg-warn-soft/60', label: 'Estimate' },
    measured: { tone: 'border-ok bg-ok-soft/50', label: 'Experimentally measured' },
  };
  const m = map[kind] ?? map.note;
  return (
    <div className={clsx('not-prose my-5 rounded-r-md border-l-4 px-4 py-3 text-sm text-ink', m.tone)}>
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">{title ?? m.label}</div>
      <div className="vl-callout-body space-y-2 leading-relaxed [&_a]:text-accent [&_a]:underline [&_code]:font-mono [&_code]:text-[0.9em] [&_li]:ml-4 [&_ol]:list-decimal [&_ul]:list-disc">
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line px-6 py-10 text-center">
      <div className="text-sm font-medium text-ink">{title}</div>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}

/** Download a text payload as a file (used for JSON/CSV exports). */
export function downloadText(filename: string, text: string, mime = 'application/json') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
