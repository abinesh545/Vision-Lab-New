import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { DEBUG_LAYERS } from '@/data/systemGraph';
import { modulePath, moduleTitle } from '@/content/registry';
import { Callout } from '@/components/ui';
import { Markdown } from '@/components/content/Markdown';

function Cell({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-0.5 pl-4">
      {items.map((t) => (
        <li key={t}>
          <Markdown compact className="inline">{t}</Markdown>
        </li>
      ))}
    </ul>
  );
}

/**
 * Layered debugging mental model, rendered bottom-up: the first layer to
 * verify (physical) is at the bottom of the visual stack on wide screens.
 */
export function DebugModel() {
  const stack = [...DEBUG_LAYERS].reverse();
  return (
    <div>
      <Callout kind="principle" title="Rule: debug bottom-up, verify each boundary">
        <p>
          Start at the physical layer and move up only after the boundary below is proven: a good image in the vendor viewer proves optics,
          sensor and link; matching frame counters prove driver and SDK; a correct result on a saved image proves the algorithm. Changing
          application code while packets are being lost on the cable wastes days.
        </p>
      </Callout>
      <div className="mb-2 flex items-center gap-1 text-xs text-muted">
        <ArrowUp size={13} aria-hidden /> Work upwards from layer 1
      </div>
      <ol className="flex flex-col gap-2">
        {stack.map((d) => {
          const n = DEBUG_LAYERS.indexOf(d) + 1;
          return (
            <li key={d.id} className="rounded-lg border border-line bg-panel">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-3 py-2">
                <h3 className="text-sm font-semibold text-ink">
                  <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent-soft text-[11px] text-accent">{n}</span>
                  {d.layer}
                </h3>
                <Link to={modulePath(d.moduleId)} className="text-xs text-accent hover:underline">
                  {moduleTitle(d.moduleId)}
                </Link>
              </div>
              <div className="grid gap-3 px-3 py-2 text-sm text-ink md:grid-cols-3">
                <div>
                  <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-bad">Typical symptoms</div>
                  <Cell items={d.symptoms} />
                </div>
                <div>
                  <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent">What to check</div>
                  <Cell items={d.checks} />
                </div>
                <div>
                  <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-ok">Tools</div>
                  <Cell items={d.tools} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
