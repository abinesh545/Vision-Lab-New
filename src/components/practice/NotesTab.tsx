import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Pencil } from 'lucide-react';
import { getModule, MODULES, modulePath, moduleTitle } from '@/content/registry';
import { getCalculator } from '@/calculators/registry';
import { useUser, type Note } from '@/lib/store/learning';
import { Button, EmptyState, downloadText } from '@/components/ui';
import { Markdown } from '@/components/content/Markdown';
import { MODULE_INDEX } from '@/content/domains';

/** Resolve a note key ("m03", "calc:<id>", other page keys) to a title and link. */
function noteTarget(key: string): { title: string; path?: string } {
  if (getModule(key) || MODULE_INDEX.some((m) => m.id === key)) return { title: moduleTitle(key), path: modulePath(key) };
  if (key.startsWith('calc:')) {
    const id = key.slice(5);
    return { title: `Calculator: ${getCalculator(id)?.title ?? id}`, path: `/calculators/${id}` };
  }
  return { title: key };
}

function NoteItem({ k, note }: { k: string; note: Note }) {
  const { setNote } = useUser();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.text);
  const t = noteTarget(k);
  return (
    <li className="rounded-lg border border-line bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="min-w-0">
          {t.path ? (
            <Link to={t.path} className="text-sm font-semibold text-ink hover:text-accent">{t.title}</Link>
          ) : (
            <span className="text-sm font-semibold text-ink">{t.title}</span>
          )}
          <div className="text-[11px] text-muted">Updated {new Date(note.updatedAt).toLocaleString()}</div>
        </div>
        {!editing && (
          <Button size="sm" variant="ghost" onClick={() => { setText(note.text); setEditing(true); }} aria-label={`Edit note for ${t.title}`}>
            <Pencil size={12} /> Edit
          </Button>
        )}
      </div>
      <div className="px-3 py-2">
        {editing ? (
          <div className="flex flex-col gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              aria-label={`Note for ${t.title}`}
              className="w-full rounded-md border border-line bg-panel p-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" variant="primary" onClick={() => { setNote(k, text); setEditing(false); }}>
                Save{text.trim() ? '' : ' (deletes note)'}
              </Button>
            </div>
          </div>
        ) : (
          <Markdown compact>{note.text}</Markdown>
        )}
      </div>
    </li>
  );
}

const orderKey = (k: string) => {
  const i = MODULES.findIndex((m) => m.id === k);
  if (i >= 0) return `0-${String(i).padStart(3, '0')}`;
  const j = MODULE_INDEX.findIndex((m) => m.id === k);
  return j >= 0 ? `0-${String(j).padStart(3, '0')}` : `1-${k}`;
};

export function NotesTab() {
  const { notes } = useUser();
  const keys = Object.keys(notes).sort((a, b) => orderKey(a).localeCompare(orderKey(b)));

  const exportAll = () => {
    const parts = keys.map((k) => `## ${noteTarget(k).title}\n\n_Updated ${new Date(notes[k].updatedAt).toISOString()}_\n\n${notes[k].text.trim()}\n`);
    const md = `# VisionLab notes\n\nExported ${new Date().toISOString()}\n\n${parts.join('\n')}`;
    downloadText(`visionlab-notes-${new Date().toISOString().slice(0, 10)}.md`, md, 'text/markdown');
  };

  if (!keys.length) return <EmptyState title="No notes yet">Write notes in the notes box at the end of each module; they appear here.</EmptyState>;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">{keys.length} note(s). Notes support Markdown and math.</p>
        <Button size="sm" onClick={exportAll}>
          <Download size={14} /> Export all as Markdown
        </Button>
      </div>
      <ul className="flex flex-col gap-3">
        {keys.map((k) => (
          <NoteItem key={`${k}-${notes[k].updatedAt}`} k={k} note={notes[k]} />
        ))}
      </ul>
    </div>
  );
}
