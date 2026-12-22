import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Calculator, FlaskConical, Image as ImageIcon, Network, Wrench, Layers } from 'lucide-react';
import { MODULES, modulePath, getModule } from '@/content/registry';
import { DOMAINS } from '@/content/domains';
import { CALCULATORS } from '@/calculators/registry';
import { Card, PageHeader, ProgressBar, Badge } from '@/components/ui';
import { useUser } from '@/lib/store/learning';
import { moduleProgress, overallProgress } from '@/lib/progress';

const SHORTCUT_CALCS = ['camera-bandwidth', 'raw-image-size', 'storage-capacity', 'field-of-view', 'pixel-to-mm', 'motion-blur', 'stereo-depth', 'laser-profile-pitch'];

/** Condensed photon-to-PLC journey; full interactive version lives at /graph. */
const JOURNEY: { label: string; module: string; layer: string }[] = [
  { label: 'Object & light', module: 'm01', layer: 'physical' },
  { label: 'Illumination', module: 'm02', layer: 'physical' },
  { label: 'Lens', module: 'm03', layer: 'physical' },
  { label: 'Sensor', module: 'm06', layer: 'electrical' },
  { label: 'ADC', module: 'm07', layer: 'electrical' },
  { label: 'RAW / Bayer', module: 'm08', layer: 'digital' },
  { label: 'ISP', module: 'm09', layer: 'hardware' },
  { label: 'Frame buffer', module: 'm17', layer: 'hardware' },
  { label: 'USB / GigE', module: 'm18', layer: 'protocol' },
  { label: 'Host & driver', module: 'm23', layer: 'driver' },
  { label: 'SDK & app', module: 'm23', layer: 'sdk' },
  { label: 'Algorithms', module: 'm24', layer: 'application' },
  { label: 'PLC / robot', module: 'm25', layer: 'application' },
];

const LAYER_COLOUR: Record<string, string> = {
  physical: 'border-ok/60 bg-ok-soft text-ok',
  electrical: 'border-warn/60 bg-warn-soft text-warn',
  digital: 'border-accent/60 bg-accent-soft text-accent',
  hardware: 'border-info/60 bg-info-soft text-info',
  protocol: 'border-bad/50 bg-bad-soft text-bad',
  driver: 'border-line bg-panel-2 text-ink',
  sdk: 'border-line bg-panel-2 text-ink',
  application: 'border-accent/60 bg-accent-soft text-accent',
};

export default function Dashboard() {
  const { completed, recent, bookmarks, quizAttempts } = useUser();
  const overall = overallProgress(completed);
  const lastModule = recent[0] ? getModule(recent[0].moduleId) : undefined;
  const nextUnfinished = MODULES.find((m) => moduleProgress(m.id, completed).ratio < 1);
  const continueModule = lastModule && moduleProgress(lastModule.id, completed).ratio < 1 ? lastModule : nextUnfinished ?? MODULES[0];
  const cases = getModule('m25');

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="VisionLab — Machine Vision Engineering"
        title="From Photons to Pixels, Intelligence and Industrial Integration"
        subtitle="A bottom-up engineering reference: physics → optics → sensor → ADC → pixel data → interfaces → drivers → SDK → algorithms → PLC. Everything runs locally in your browser."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Learning progress" className="lg:col-span-1">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums text-ink">{Math.round(overall.ratio * 100)}%</span>
            <span className="text-sm text-muted">
              {overall.done} of {overall.total} sections
            </span>
          </div>
          <ProgressBar value={overall.ratio} className="mt-3" label="Overall progress" />
          <ul className="mt-4 space-y-2">
            {DOMAINS.map((d) => {
              const mods = MODULES.filter((m) => m.domain === d.id);
              if (!mods.length) return null;
              let done = 0;
              let total = 0;
              mods.forEach((m) => {
                const p = moduleProgress(m.id, completed);
                done += p.done;
                total += p.total;
              });
              return (
                <li key={d.id} className="text-xs">
                  <div className="mb-0.5 flex justify-between text-muted">
                    <span>{d.title}</span>
                    <span className="tabular-nums">{total ? Math.round((done / total) * 100) : 0}%</span>
                  </div>
                  <ProgressBar value={total ? done / total : 0} label={d.title} />
                </li>
              );
            })}
          </ul>
          {quizAttempts.length > 0 && (
            <div className="mt-4 text-xs text-muted">
              Last quiz: {quizAttempts[0].correct}/{quizAttempts[0].total} in {getModule(quizAttempts[0].moduleId)?.title}
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-2">
          {continueModule && (
            <Link to={modulePath(continueModule.id)} className="group rounded-lg border border-accent/40 bg-accent-soft/30 p-5 hover:border-accent">
              <div className="text-xs font-medium uppercase tracking-wider text-accent">{lastModule ? 'Continue learning' : 'Start here'}</div>
              <div className="mt-1 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-lg font-semibold text-ink">
                    {continueModule.number}. {continueModule.title}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-sm text-muted">{continueModule.summary}</p>
                </div>
                <ArrowRight className="shrink-0 text-accent transition-transform group-hover:translate-x-1" />
              </div>
              <ProgressBar value={moduleProgress(continueModule.id, completed).ratio} className="mt-3 bg-panel" label="Module progress" />
            </Link>
          )}

          <Card title="System architecture — the data journey" actions={<Link to="/graph" className="text-xs text-accent hover:underline">Open knowledge graph →</Link>}>
            <ol className="flex flex-wrap items-center gap-1.5">
              {JOURNEY.map((j, i) => (
                <li key={j.label} className="flex items-center gap-1.5">
                  <Link to={modulePath(j.module)} className={`rounded border px-2 py-1 text-xs font-medium hover:opacity-80 ${LAYER_COLOUR[j.layer]}`}>
                    {j.label}
                  </Link>
                  {i < JOURNEY.length - 1 && <span className="text-muted">→</span>}
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-muted">Colours mark the layer: physical, electrical, digital data, hardware processing, protocol, driver/SDK and application.</p>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Engineering calculator shortcuts" className="lg:col-span-2" actions={<Link to="/calculators" className="text-xs text-accent hover:underline">All {CALCULATORS.length} calculators →</Link>}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SHORTCUT_CALCS.map((id) => CALCULATORS.find((c) => c.id === id)).filter(Boolean).map((c) => (
              <Link key={c!.id} to={`/calculators/${c!.id}`} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm hover:border-accent/50 hover:bg-panel-2">
                <Calculator size={15} className="shrink-0 text-accent" />
                <span className="truncate text-ink">{c!.title}</span>
                <span className="ml-auto truncate text-[11px] text-muted">{c!.category}</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card title="Labs & tools">
          <ul className="space-y-1.5 text-sm">
            {[
              { to: '/simulations', icon: FlaskConical, label: 'Simulation laboratory' },
              { to: '/playground', icon: ImageIcon, label: 'Image processing playground' },
              { to: '/graph', icon: Network, label: 'System knowledge graph' },
              { to: '/troubleshooting', icon: Wrench, label: 'Troubleshooting guide' },
              { to: '/practice/revision', icon: Layers, label: 'Revision session' },
            ].map(({ to, icon: Icon, label }) => (
              <li key={to}>
                <Link to={to} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-ink hover:bg-panel-2">
                  <Icon size={15} className="text-accent" /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Recently viewed">
          {recent.length === 0 ? (
            <p className="text-sm text-muted">Chapters you open appear here.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {recent.slice(0, 6).map((r) => {
                const m = getModule(r.moduleId);
                return m ? (
                  <li key={r.moduleId} className="flex items-center justify-between gap-2">
                    <Link to={modulePath(m.id)} className="truncate text-accent hover:underline">
                      {m.number}. {m.title}
                    </Link>
                    <span className="shrink-0 text-[11px] text-muted">{new Date(r.at).toLocaleDateString()}</span>
                  </li>
                ) : null;
              })}
            </ul>
          )}
        </Card>
        <Card title="Bookmarked concepts" actions={<Link to="/notes" className="text-xs text-accent hover:underline">Notebook →</Link>}>
          {bookmarks.length === 0 ? (
            <p className="text-sm text-muted">Use the bookmark buttons on chapters, calculators and formulas.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {bookmarks.slice(0, 6).map((b) => (
                <li key={b.id} className="flex items-center gap-2">
                  <Bookmark size={13} className="shrink-0 text-muted" />
                  <Link to={b.path} className="truncate text-accent hover:underline">{b.title}</Link>
                  <Badge className="ml-auto">{b.type}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Practical case studies">
          {cases ? (
            <ul className="space-y-1 text-sm">
              {cases.sections.filter((s) => s.level === 2).slice(0, 8).map((s) => (
                <li key={s.id}>
                  <Link to={modulePath('m25', s.id)} className="text-accent hover:underline">{s.title}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Case studies module not loaded.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
