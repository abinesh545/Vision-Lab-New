import { useRef, useState } from 'react';
import { Download, Upload, Trash2 } from 'lucide-react';
import { Button, Card, PageHeader, Segmented, downloadText, Stat } from '@/components/ui';
import { createBackup, useUser, STORAGE_KEY, type Theme } from '@/lib/store/learning';
import { overallProgress } from '@/lib/progress';

export default function Settings() {
  const state = useUser();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const overall = overallProgress(state.completed);
  const bytes = (() => {
    try {
      return new Blob([localStorage.getItem(STORAGE_KEY) ?? '']).size;
    } catch {
      return 0;
    }
  })();

  const doExport = () => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    downloadText(`visionlab-backup-${stamp}.json`, JSON.stringify(createBackup(state), null, 2));
    setMsg({ ok: true, text: 'Backup downloaded. Keep it somewhere safe (e.g. a synced folder or the repository).' });
  };

  const doImport = async (file: File) => {
    try {
      const json = JSON.parse(await file.text());
      if (mode === 'replace' && !window.confirm('Replace ALL current local data with the backup? This cannot be undone.')) return;
      state.importState(json, mode);
      setMsg({ ok: true, text: `Backup “${file.name}” imported (${mode}).` });
    } catch (e) {
      setMsg({ ok: false, text: `Import failed: ${(e as Error).message}` });
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="Personal" title="Settings & backup" subtitle="All personal data is stored only in this browser’s localStorage. Export regularly so nothing is lost when switching browsers or clearing site data." />
      <div className="grid gap-4">
        <Card title="Appearance">
          <Segmented<Theme>
            label="Theme"
            value={state.theme}
            onChange={state.setTheme}
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </Card>

        <Card title="Stored data">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Sections done" value={`${overall.done}/${overall.total}`} />
            <Stat label="Bookmarks" value={state.bookmarks.length} />
            <Stat label="Notes" value={Object.keys(state.notes).length} />
            <Stat label="Flashcards seen" value={Object.keys(state.flashcards).length} />
            <Stat label="Quiz attempts" value={state.quizAttempts.length} />
            <Stat label="Exercises done" value={Object.keys(state.exercisesDone).length} />
            <Stat label="Saved calcs" value={state.savedCalcs.length} />
            <Stat label="Storage used" value={(bytes / 1024).toFixed(1)} unit="KiB" />
          </div>
        </Card>

        <Card title="Backup & restore">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={doExport}>
              <Download size={15} /> Export backup (.json)
            </Button>
            <div className="flex items-center gap-2">
              <Segmented
                label="Import mode"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'merge', label: 'Merge' },
                  { value: 'replace', label: 'Replace' },
                ]}
              />
              <Button onClick={() => fileRef.current?.click()}>
                <Upload size={15} /> Import backup…
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="Backup file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) doImport(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">
            <b>Merge</b> unions progress, bookmarks and history, keeping the newer version of each note. <b>Replace</b> overwrites everything with the file’s content.
          </p>
          {msg && (
            <div role="status" className={`mt-3 rounded-md px-3 py-2 text-sm ${msg.ok ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`}>
              {msg.text}
            </div>
          )}
        </Card>

        <Card title="Danger zone">
          <Button
            variant="danger"
            onClick={() => {
              if (window.confirm('Delete all local progress, notes, bookmarks and history? Export a backup first if unsure.')) {
                state.resetAll();
                setMsg({ ok: true, text: 'All local data cleared.' });
              }
            }}
          >
            <Trash2 size={15} /> Reset all local data
          </Button>
        </Card>
      </div>
    </div>
  );
}
