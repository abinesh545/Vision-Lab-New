import { useMemo, useState } from 'react';
import { RotateCw } from 'lucide-react';
import type { Flashcard } from '@/content/types';
import { Badge, Button } from '@/components/ui';
import { Markdown } from '@/components/content/Markdown';
import { useUser } from '@/lib/store/learning';

/**
 * Leitner-box flashcards. "Got it" promotes the card one box (longer interval),
 * "Again" returns it to box 0. When `dueOnly` is set, only cards due now are shown.
 */
export function FlashcardDeck({ cards, dueOnly = false }: { cards: Flashcard[]; dueOnly?: boolean }) {
  const { flashcards, reviewFlashcard } = useUser();
  const [now] = useState(() => Date.now());
  const deck = useMemo(() => (dueOnly ? cards.filter((c) => (flashcards[c.id]?.due ?? 0) <= now) : cards), [cards, dueOnly, flashcards, now]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  if (!cards.length) return <p className="text-sm text-muted">No flashcards available.</p>;
  if (dueOnly && reviewed >= deck.length && reviewed > 0) {
    return <div className="rounded-lg border border-line bg-panel p-6 text-center text-sm text-muted">Session complete — {reviewed} card(s) reviewed.</div>;
  }
  if (!deck.length) return <div className="rounded-lg border border-line bg-panel p-6 text-center text-sm text-muted">No cards are due. Come back later or study the full deck.</div>;

  const card = deck[idx % deck.length];
  const state = flashcards[card.id];
  const answer = (remembered: boolean) => {
    reviewFlashcard(card.id, remembered);
    setFlipped(false);
    setReviewed((r) => r + 1);
    if (!dueOnly) setIdx((i) => (i + 1) % deck.length);
  };

  return (
    <div className="flex flex-col gap-3" data-testid="flashcards">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          Card {(idx % deck.length) + 1} of {deck.length}
          {dueOnly && ` · ${reviewed} reviewed`}
        </span>
        <Badge tone="accent">Box {state?.box ?? 0}</Badge>
      </div>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? 'Show question' : 'Show answer'}
        className="min-h-44 rounded-lg border border-line bg-panel p-6 text-left transition-colors hover:border-accent/50"
      >
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{flipped ? 'Answer' : 'Question'}</div>
        <Markdown compact>{flipped ? card.back : card.front}</Markdown>
        {!flipped && (
          <div className="mt-4 flex items-center gap-1 text-xs text-muted">
            <RotateCw size={12} /> Click to reveal
          </div>
        )}
      </button>
      <div className="flex flex-wrap justify-end gap-2">
        {!dueOnly && (
          <Button variant="ghost" onClick={() => { setIdx((i) => (i + 1) % deck.length); setFlipped(false); }}>
            Skip
          </Button>
        )}
        <Button variant="danger" disabled={!flipped} onClick={() => answer(false)}>Again</Button>
        <Button variant="primary" disabled={!flipped} onClick={() => answer(true)}>Got it</Button>
      </div>
    </div>
  );
}
