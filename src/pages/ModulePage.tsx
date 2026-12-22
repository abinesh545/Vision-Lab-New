import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Bookmark, BookmarkCheck, CheckCircle2, ChevronLeft, ChevronRight, Circle, Clock, Printer } from 'lucide-react';
import { getModule, MODULES, chapterSections, loadModuleBody, modulePath, moduleTitle } from '@/content/registry';
import { DOMAINS } from '@/content/domains';
import { Markdown } from '@/components/content/Markdown';
import { Breadcrumbs } from '@/components/layout/AppLayout';
import { Badge, Button, ProgressBar, TeX } from '@/components/ui';
import { QuizRunner } from '@/components/learning/QuizRunner';
import { ExerciseList } from '@/components/learning/ExerciseList';
import { FlashcardDeck } from '@/components/learning/FlashcardDeck';
import { useUser } from '@/lib/store/learning';
import { moduleProgress } from '@/lib/progress';
import { getCalculator } from '@/calculators/registry';
import { getSimulationMeta } from '@/simulations/registry';
import { Loading } from '@/components/content/Widget';
import NotFound from './NotFound';

/** Lazily loads the markdown body of a module. */
function useModuleBody(id: string | undefined) {
  const [state, setState] = useState<{ id?: string; body?: string; error?: string }>({});
  useEffect(() => {
    if (!id) return;
    let alive = true;
    loadModuleBody(id).then(
      (body) => alive && setState({ id, body }),
      (e: Error) => alive && setState({ id, error: e.message }),
    );
    return () => {
      alive = false;
    };
  }, [id]);
  return state.id === id ? state : {};
}

function useScrollSpy(ids: string[], ready: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-80px 0px -65% 0px' },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [ids, ready]);
  return active;
}

function NotesBox({ moduleId }: { moduleId: string }) {
  const { notes, setNote } = useUser();
  const [text, setText] = useState(notes[moduleId]?.text ?? '');
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    setText(useUser.getState().notes[moduleId]?.text ?? '');
    setSaved(true);
  }, [moduleId]);
  useEffect(() => {
    if (saved) return;
    const t = setTimeout(() => {
      setNote(moduleId, text);
      setSaved(true);
    }, 600);
    return () => clearTimeout(t);
  }, [text, saved, moduleId, setNote]);
  return (
    <div>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        rows={6}
        placeholder="Your notes for this module (Markdown supported in the Notebook view)…"
        aria-label="Personal notes"
        className="w-full resize-y rounded-md border border-line bg-panel p-2 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
      />
      <div className="mt-1 text-[11px] text-muted">{saved ? (notes[moduleId] ? `Saved ${new Date(notes[moduleId].updatedAt).toLocaleString()}` : 'Stored locally in this browser') : 'Saving…'}</div>
    </div>
  );
}

function AsideSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-line py-4 first:pt-0 last:border-0">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</div>
      {children}
    </div>
  );
}

type PracticeTab = 'quiz' | 'flashcards' | 'exercises';

export default function ModulePage() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const mod = getModule(slug);
  const user = useUser();
  const { completed, setSectionComplete, setModuleComplete, toggleBookmark, bookmarks, visitModule } = user;
  const [practice, setPractice] = useState<PracticeTab>('quiz');
  const contentRef = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => (mod ? mod.sections : []), [mod]);
  const chapters = useMemo(() => (mod ? chapterSections(mod) : []), [mod]);
  const ids = useMemo(() => sections.map((s) => s.id), [sections]);
  const { body, error } = useModuleBody(mod?.id);
  const active = useScrollSpy(ids, !!body);

  useEffect(() => {
    if (mod) visitModule(mod.id);
  }, [mod, visitModule]);

  const target = params.get('s');
  useEffect(() => {
    if (target) {
      const t = setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      return () => clearTimeout(t);
    }
    window.scrollTo({ top: 0 });
  }, [target, slug, body]);

  if (!mod) return <NotFound />;

  const idx = MODULES.findIndex((m) => m.id === mod.id);
  const prev = MODULES[idx - 1];
  const next = MODULES[idx + 1];
  const progress = moduleProgress(mod.id, completed);
  const domain = DOMAINS.find((d) => d.id === mod.domain);
  const bookmarkId = `module:${mod.id}`;
  const bookmarked = bookmarks.some((b) => b.id === bookmarkId);
  const activeChapter = (() => {
    if (!active) return null;
    const i = sections.findIndex((s) => s.id === active);
    for (let k = i; k >= 0; k--) if (sections[k].level === 2) return sections[k].id;
    return null;
  })();

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', `#${modulePath(mod.id, id)}`);
  };

  return (
    <div className="mx-auto flex max-w-[1500px] gap-8">
      <article className="min-w-0 flex-1" ref={contentRef}>
        <Breadcrumbs items={[{ label: 'Knowledge base', to: '/learn' }, { label: domain?.title ?? '' }, { label: `${mod.number}. ${mod.title}` }]} />
        <header className="mb-6 border-b border-line pb-5">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="accent">Module {mod.number}</Badge>
            <Badge tone={mod.difficulty === 'advanced' ? 'bad' : mod.difficulty === 'intermediate' ? 'warn' : 'ok'}>{mod.difficulty}</Badge>
            <span className="flex items-center gap-1 text-xs text-muted">
              <Clock size={12} /> ~{mod.estimatedMinutes} min
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{mod.title}</h1>
          <p className="mt-2 max-w-3xl text-[15px] text-muted">{mod.summary}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex min-w-48 items-center gap-2">
              <ProgressBar value={progress.ratio} className="w-32" label="Module progress" />
              <span className="whitespace-nowrap text-xs tabular-nums text-muted">
                {progress.done}/{progress.total} sections
              </span>
            </div>
            <div className="no-print ml-auto flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setModuleComplete(mod.id, chapters.map((c) => c.id), progress.ratio < 1)}>
                <CheckCircle2 size={14} /> {progress.ratio < 1 ? 'Mark module complete' : 'Mark incomplete'}
              </Button>
              <Button size="sm" onClick={() => toggleBookmark({ id: bookmarkId, type: 'module', path: modulePath(mod.id), title: mod.title })}>
                {bookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />} {bookmarked ? 'Bookmarked' : 'Bookmark'}
              </Button>
              <Button size="sm" onClick={() => window.print()} title="Print or save as PDF">
                <Printer size={14} /> Print / PDF
              </Button>
            </div>
          </div>
          {mod.prerequisites.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs xl:hidden">
              <span className="text-muted">Prerequisites:</span>
              {mod.prerequisites.map((p) => (
                <Link key={p} to={modulePath(p)} className="text-accent hover:underline">
                  {moduleTitle(p)}
                </Link>
              ))}
            </div>
          )}
        </header>

        {body !== undefined ? <Markdown>{body}</Markdown> : error ? <p role="alert" className="text-sm text-bad">Could not load this chapter: {error}</p> : <Loading label="Loading chapter…" />}

        {(mod.quiz.length > 0 || mod.flashcards.length > 0 || mod.exercises.length > 0) && (
          <section className="no-print mt-12 border-t border-line pt-6" aria-labelledby="practice-heading">
            <h2 id="practice-heading" className="mb-3 text-xl font-semibold text-ink">
              Practice & revision
            </h2>
            <div className="mb-4 flex gap-1" role="tablist">
              {(
                [
                  ['quiz', `Revision quiz (${mod.quiz.length})`],
                  ['flashcards', `Flashcards (${mod.flashcards.length})`],
                  ['exercises', `Practical exercises (${mod.exercises.length})`],
                ] as [PracticeTab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={practice === id}
                  onClick={() => setPractice(id)}
                  className={clsx('rounded-md px-3 py-1.5 text-sm', practice === id ? 'bg-accent-soft font-medium text-accent' : 'text-muted hover:bg-panel-2')}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="max-w-3xl">
              {practice === 'quiz' && <QuizRunner key={mod.id} questions={mod.quiz} moduleId={mod.id} title={mod.title} />}
              {practice === 'flashcards' && <FlashcardDeck key={mod.id} cards={mod.flashcards} />}
              {practice === 'exercises' && <ExerciseList exercises={mod.exercises} />}
            </div>
          </section>
        )}

        <section className="no-print mt-10 max-w-3xl xl:hidden" aria-label="Personal notes">
          <h2 className="mb-2 text-lg font-semibold text-ink">Personal notes</h2>
          <NotesBox moduleId={mod.id} />
        </section>

        {/* Printed version still includes exercises for offline study */}
        <section className="hidden print:block">
          <h2>Practical exercises</h2>
          {mod.exercises.map((e) => (
            <div key={e.id}>
              <h3>{e.title}</h3>
              <Markdown>{e.prompt}</Markdown>
            </div>
          ))}
        </section>

        {mod.references.length > 0 && (
          <section className="mt-10 border-t border-line pt-6" aria-labelledby="refs-heading">
            <h2 id="refs-heading" className="mb-3 text-lg font-semibold text-ink">
              References & sources
            </h2>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm">
              {mod.references.map((r) => (
                <li key={r.title} className="text-ink">
                  {r.url ? (
                    <a href={r.url} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">
                      {r.title}
                    </a>
                  ) : (
                    r.title
                  )}
                  {r.source && <span className="text-muted"> — {r.source}</span>}
                  {r.note && <span className="block text-xs text-muted">{r.note}</span>}
                </li>
              ))}
            </ol>
          </section>
        )}

        <nav className="no-print mt-10 flex flex-wrap justify-between gap-3 border-t border-line pt-5" aria-label="Module navigation">
          {prev ? (
            <Link to={modulePath(prev.id)} className="group flex max-w-[48%] items-center gap-2 rounded-md border border-line px-3 py-2 text-sm hover:border-accent/50">
              <ChevronLeft size={16} className="text-muted" />
              <span className="min-w-0">
                <span className="block text-[11px] text-muted">Previous</span>
                <span className="block truncate text-ink">{prev.title}</span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link to={modulePath(next.id)} className="group ml-auto flex max-w-[48%] items-center gap-2 rounded-md border border-line px-3 py-2 text-right text-sm hover:border-accent/50">
              <span className="min-w-0">
                <span className="block text-[11px] text-muted">Next</span>
                <span className="block truncate text-ink">{next.title}</span>
              </span>
              <ChevronRight size={16} className="text-muted" />
            </Link>
          )}
        </nav>
      </article>

      <aside className="no-print sticky top-20 hidden h-[calc(100vh-6rem)] w-72 shrink-0 overflow-y-auto pb-6 xl:block" aria-label="Chapter tools">
        <AsideSection title="On this page">
          <ul className="space-y-0.5 text-[13px]">
            {sections.map((s) => {
              const key = `${mod.id}/${s.id}`;
              const done = !!completed[key];
              return (
                <li key={s.id} className={clsx('flex items-start gap-1.5', s.level === 3 && 'pl-5')}>
                  {s.level === 2 && (
                    <button
                      type="button"
                      onClick={() => setSectionComplete(mod.id, s.id, !done)}
                      aria-label={`${done ? 'Unmark' : 'Mark'} “${s.title}” complete`}
                      className="mt-0.5 shrink-0 text-muted hover:text-ok"
                    >
                      {done ? <CheckCircle2 size={14} className="text-ok" /> : <Circle size={14} />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => scrollTo(s.id)}
                    className={clsx(
                      'min-w-0 text-left leading-snug hover:text-accent',
                      active === s.id || activeChapter === s.id ? 'font-medium text-accent' : s.level === 3 ? 'text-muted' : 'text-ink/85',
                    )}
                  >
                    {s.title}
                  </button>
                </li>
              );
            })}
          </ul>
        </AsideSection>
        {mod.keyFormulas.length > 0 && (
          <AsideSection title="Key formulas">
            <ul className="space-y-2.5">
              {mod.keyFormulas.map((f) => (
                <li key={f.label} className="text-xs">
                  <div className="mb-0.5 text-muted">{f.label}</div>
                  <div className="overflow-x-auto rounded bg-panel-2/60 px-2 py-1 text-ink">
                    <TeX>{f.latex}</TeX>
                  </div>
                  {f.calcId && getCalculator(f.calcId) && (
                    <Link to={`/calculators/${f.calcId}`} className="text-[11px] text-accent hover:underline">
                      Open calculator →
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </AsideSection>
        )}
        {mod.prerequisites.length > 0 && (
          <AsideSection title="Prerequisites">
            <ul className="space-y-1 text-[13px]">
              {mod.prerequisites.map((p) => (
                <li key={p}>
                  <Link to={modulePath(p)} className="text-accent hover:underline">{moduleTitle(p)}</Link>
                </li>
              ))}
            </ul>
          </AsideSection>
        )}
        {mod.related.length > 0 && (
          <AsideSection title="Related concepts">
            <ul className="space-y-1 text-[13px]">
              {mod.related.map((p) => (
                <li key={p}>
                  <Link to={modulePath(p)} className="text-accent hover:underline">{moduleTitle(p)}</Link>
                </li>
              ))}
            </ul>
          </AsideSection>
        )}
        {(mod.calculators.length > 0 || mod.simulations.length > 0) && (
          <AsideSection title="Labs for this module">
            <ul className="space-y-1 text-[13px]">
              {mod.calculators.map((c) => {
                const d = getCalculator(c);
                return d ? (
                  <li key={c}>
                    <Link to={`/calculators/${c}`} className="text-accent hover:underline">⌗ {d.title}</Link>
                  </li>
                ) : null;
              })}
              {mod.simulations.map((s) => {
                const d = getSimulationMeta(s);
                return d ? (
                  <li key={s}>
                    <Link to={`/simulations/${s}`} className="text-accent hover:underline">▶ {d.title}</Link>
                  </li>
                ) : null;
              })}
            </ul>
          </AsideSection>
        )}
        <AsideSection title="Personal notes">
          <NotesBox moduleId={mod.id} />
        </AsideSection>
      </aside>
    </div>
  );
}
