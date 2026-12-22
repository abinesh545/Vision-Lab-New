import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import {
  BookOpen, Calculator, ChevronDown, ChevronRight, FlaskConical, GraduationCap, Image as ImageIcon, LayoutDashboard,
  Library, Menu, Moon, Network, NotebookPen, Search, Settings, Sigma, Sun, Monitor, Wrench, X, Layers, Repeat, ListChecks,
} from 'lucide-react';
import { DOMAINS } from '@/content/domains';
import { MODULES, modulePath } from '@/content/registry';
import { useUser, type Theme } from '@/lib/store/learning';
import { moduleProgress } from '@/lib/progress';
// Search (and its index of formulas, glossary, troubleshooting) loads on first open.
const SearchDialog = lazy(() => import('./SearchDialog'));

/** Applies the theme class to <html>, following the OS setting for 'system'. */
export function useThemeEffect() {
  const theme = useUser((s) => s.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && mq.matches));
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

function NavItem({ to, icon, children, end }: { to: string; icon: ReactNode; children: ReactNode; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx('flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm', isActive ? 'bg-accent-soft font-medium text-accent' : 'text-ink/85 hover:bg-panel-2 hover:text-ink')
      }
    >
      <span className="shrink-0 opacity-80">{icon}</span>
      <span className="truncate">{children}</span>
    </NavLink>
  );
}

function GroupLabel({ children }: { children: ReactNode }) {
  return <div className="mb-1 mt-5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">{children}</div>;
}

function Sidebar() {
  const { sidebarCollapsed, toggleSidebarGroup, completed } = useUser();
  const loc = useLocation();
  return (
    <nav aria-label="Primary" className="flex h-full flex-col overflow-y-auto px-3 pb-8 pt-3">
      <NavItem to="/" end icon={<LayoutDashboard size={16} />}>Dashboard</NavItem>
      <NavItem to="/graph" icon={<Network size={16} />}>System knowledge graph</NavItem>
      <NavItem to="/learn" end icon={<BookOpen size={16} />}>All modules</NavItem>

      <GroupLabel>Knowledge base</GroupLabel>
      {DOMAINS.map((d) => {
        const mods = MODULES.filter((m) => m.domain === d.id);
        if (!mods.length) return null;
        const containsActive = mods.some((m) => loc.pathname === `/learn/${m.slug}`);
        const collapsed = sidebarCollapsed[d.id] ?? !containsActive;
        return (
          <div key={d.id} className="mb-0.5">
            <button
              type="button"
              onClick={() => toggleSidebarGroup(d.id)}
              aria-expanded={!collapsed}
              className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[13px] font-medium text-ink hover:bg-panel-2"
            >
              {collapsed ? <ChevronRight size={14} className="text-muted" /> : <ChevronDown size={14} className="text-muted" />}
              <span className="truncate">{d.title}</span>
            </button>
            {!collapsed && (
              <ul className="mb-1 ml-3.5 border-l border-line pl-2">
                {mods.map((m) => {
                  const p = moduleProgress(m.id, completed);
                  return (
                    <li key={m.id}>
                      <NavLink
                        to={modulePath(m.id)}
                        className={({ isActive }) =>
                          clsx('flex items-center gap-2 rounded-md px-2 py-1 text-[13px]', isActive ? 'bg-accent-soft font-medium text-accent' : 'text-muted hover:bg-panel-2 hover:text-ink')
                        }
                      >
                        <span className="w-5 shrink-0 font-mono text-[11px] tabular-nums">{String(m.number).padStart(2, '0')}</span>
                        <span className="min-w-0 flex-1 truncate">{m.title}</span>
                        {p.ratio === 1 ? (
                          <span className="h-2 w-2 rounded-full bg-ok" title="Completed" />
                        ) : p.done > 0 ? (
                          <span className="h-2 w-2 rounded-full border border-accent bg-accent/40" title={`${p.done}/${p.total} sections`} />
                        ) : null}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}

      <GroupLabel>Engineering labs</GroupLabel>
      <NavItem to="/calculators" icon={<Calculator size={16} />}>Calculator laboratory</NavItem>
      <NavItem to="/simulations" icon={<FlaskConical size={16} />}>Simulation laboratory</NavItem>
      <NavItem to="/playground" icon={<ImageIcon size={16} />}>Image playground</NavItem>

      <GroupLabel>Reference</GroupLabel>
      <NavItem to="/formulas" icon={<Sigma size={16} />}>Formula library</NavItem>
      <NavItem to="/troubleshooting" icon={<Wrench size={16} />}>Troubleshooting</NavItem>
      <NavItem to="/glossary" icon={<Library size={16} />}>Glossary</NavItem>

      <GroupLabel>Practice</GroupLabel>
      <NavItem to="/practice/quiz" icon={<GraduationCap size={16} />}>Quizzes</NavItem>
      <NavItem to="/practice/flashcards" icon={<Layers size={16} />}>Flashcards</NavItem>
      <NavItem to="/practice/revision" icon={<Repeat size={16} />}>Revision session</NavItem>
      <NavItem to="/practice/exercises" icon={<ListChecks size={16} />}>Exercises</NavItem>

      <GroupLabel>Personal</GroupLabel>
      <NavItem to="/notes" icon={<NotebookPen size={16} />}>Notebook & bookmarks</NavItem>
      <NavItem to="/settings" icon={<Settings size={16} />}>Settings & backup</NavItem>
    </nav>
  );
}

const THEME_CYCLE: Theme[] = ['system', 'light', 'dark'];

export function AppLayout({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { theme, setTheme } = useUser();
  const loc = useLocation();
  useThemeEffect();

  useEffect(() => setNavOpen(false), [loc.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <div className="min-h-full">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }} className="sr-only z-50 rounded bg-accent px-3 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:left-2 focus:top-2">
        Skip to content
      </a>
      <header className="no-print sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-panel/95 px-3 backdrop-blur sm:px-4">
        <button type="button" className="rounded-md p-1.5 text-muted hover:bg-panel-2 lg:hidden" onClick={() => setNavOpen((v) => !v)} aria-label="Toggle navigation" aria-expanded={navOpen}>
          {navOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
            <rect width="32" height="32" rx="7" fill="var(--accent)" />
            <circle cx="16" cy="16" r="7.5" fill="none" stroke="var(--accent-ink)" strokeWidth="2.2" />
            <circle cx="16" cy="16" r="2.6" fill="var(--accent-ink)" />
            <path d="M3 16h5.5M23.5 16H29" stroke="var(--accent-ink)" strokeWidth="2" />
          </svg>
          <div className="hidden min-w-0 leading-tight min-[420px]:block">
            <div className="truncate text-[15px] font-semibold text-ink">VisionLab</div>
            <div className="hidden truncate text-[11px] text-muted sm:block">Machine Vision Engineering</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="ml-auto flex h-9 w-full max-w-md items-center gap-2 rounded-md border border-line bg-panel-2/60 px-3 text-sm text-muted hover:border-accent/50 sm:ml-6"
          aria-label="Open search"
        >
          <Search size={15} />
          <span className="truncate">Search…</span>
          <kbd className="ml-auto hidden rounded border border-line px-1.5 font-mono text-[10px] sm:inline">Ctrl K</kbd>
        </button>
        <button
          type="button"
          onClick={() => setTheme(THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length])}
          className="rounded-md p-2 text-muted hover:bg-panel-2 hover:text-ink"
          aria-label={`Theme: ${theme}. Click to change.`}
          title={`Theme: ${theme}`}
        >
          <ThemeIcon size={18} />
        </button>
      </header>

      <div className="flex">
        <aside
          className={clsx(
            'no-print fixed inset-y-0 left-0 top-14 z-30 w-72 shrink-0 border-r border-line bg-panel transition-transform lg:sticky lg:h-[calc(100vh-3.5rem)] lg:translate-x-0',
            navOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <Sidebar />
        </aside>
        {navOpen && <div className="fixed inset-0 top-14 z-20 bg-black/30 lg:hidden" onClick={() => setNavOpen(false)} aria-hidden="true" />}
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
      {searchOpen && (
        <Suspense fallback={null}>
          <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="no-print mb-3 flex flex-wrap items-center gap-1 text-xs text-muted">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ChevronRight size={12} />}
          {it.to ? <Link to={it.to} className="hover:text-accent hover:underline">{it.label}</Link> : <span className="text-ink">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}
