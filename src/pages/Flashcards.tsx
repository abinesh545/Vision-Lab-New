import { useMemo, useState } from 'react';
import { MODULES } from '@/content/registry';
import { Card, EmptyState, PageHeader, SelectField, Toggle } from '@/components/ui';
import { FlashcardDeck } from '@/components/learning/FlashcardDeck';
import { DeckStats } from '@/components/practice/DeckStats';
import { allFlashcards } from '@/components/practice/pool';
import { useUser } from '@/lib/store/learning';

export default function Flashcards() {
  const { flashcards } = useUser();
  const [moduleId, setModuleId] = useState('all');
  const [dueOnly, setDueOnly] = useState(true);
  const [now] = useState(() => Date.now());
  const [session, setSession] = useState(0);

  const pool = useMemo(() => allFlashcards(), []);
  const cards = useMemo(() => (moduleId === 'all' ? pool : pool.filter((c) => c.moduleId === moduleId)).map((c) => c.item), [pool, moduleId]);
  const modules = MODULES.filter((m) => (m.flashcards?.length ?? 0) > 0);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Practice"
        title="Flashcards"
        subtitle="Spaced repetition with Leitner boxes: cards you remember move to longer intervals, cards you miss come back immediately."
      />
      {pool.length === 0 ? (
        <EmptyState title="No flashcards yet">Module content is still being written; flashcards appear here automatically.</EmptyState>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-end gap-4">
              <div className="min-w-56 flex-1">
                <SelectField
                  label="Deck"
                  value={moduleId}
                  onChange={(v) => { setModuleId(v); setSession((s) => s + 1); }}
                  options={[
                    { value: 'all', label: `All modules (${pool.length})` },
                    ...modules.map((m) => ({ value: m.id, label: `${m.number}. ${m.title} (${m.flashcards.length})` })),
                  ]}
                />
              </div>
              <div className="pb-2">
                <Toggle label="Due only" checked={dueOnly} onChange={(v) => { setDueOnly(v); setSession((s) => s + 1); }} />
              </div>
            </div>
            <FlashcardDeck key={`${moduleId}-${dueOnly}-${session}`} cards={cards} dueOnly={dueOnly} />
          </div>
          <Card title="Deck statistics">
            <DeckStats ids={cards.map((c) => c.id)} state={flashcards} now={now} />
          </Card>
        </div>
      )}
    </div>
  );
}
