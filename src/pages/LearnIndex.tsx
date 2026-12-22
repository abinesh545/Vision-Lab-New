import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { MODULES, modulePath } from '@/content/registry';
import { DOMAINS } from '@/content/domains';
import { Badge, PageHeader, ProgressBar } from '@/components/ui';
import { useUser } from '@/lib/store/learning';
import { moduleProgress } from '@/lib/progress';

export default function LearnIndex() {
  const { completed } = useUser();
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Knowledge base"
        title={`${MODULES.length} engineering modules`}
        subtitle="Ordered bottom-up, following the data journey from photons to the PLC. Each module explains what, why, physical principle, internals, hardware, protocols, data representations, parameters, selection, misconceptions, limitations, troubleshooting and industrial use."
      />
      {DOMAINS.map((d) => {
        const mods = MODULES.filter((m) => m.domain === d.id);
        if (!mods.length) return null;
        return (
          <section key={d.id} className="mb-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">{d.title}</h2>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {mods.map((m) => {
                const p = moduleProgress(m.id, completed);
                return (
                  <Link key={m.id} to={modulePath(m.id)} className="flex flex-col rounded-lg border border-line bg-panel p-4 hover:border-accent/50">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="font-mono text-xs text-accent">M{String(m.number).padStart(2, '0')}</span>
                      <Badge tone={m.difficulty === 'advanced' ? 'bad' : m.difficulty === 'intermediate' ? 'warn' : 'ok'}>{m.difficulty}</Badge>
                      <span className="ml-auto flex items-center gap-1 text-[11px] text-muted">
                        <Clock size={11} /> {m.estimatedMinutes} min
                      </span>
                    </div>
                    <div className="font-semibold text-ink">{m.title}</div>
                    <p className="mt-1 line-clamp-3 flex-1 text-sm text-muted">{m.summary}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <ProgressBar value={p.ratio} label={`${m.title} progress`} />
                      <span className="shrink-0 text-[11px] tabular-nums text-muted">
                        {p.done}/{p.total}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
