import { LEITNER_DAYS, type FlashcardState } from '@/lib/store/learning';
import { Stat } from '@/components/ui';

/** Leitner box distribution + due count for a set of card ids. */
export function deckStats(ids: string[], state: Record<string, FlashcardState>, now: number) {
  const boxes = LEITNER_DAYS.map(() => 0);
  let due = 0;
  let fresh = 0;
  for (const id of ids) {
    const s = state[id];
    if (!s) fresh++;
    boxes[Math.min(s?.box ?? 0, boxes.length - 1)]++;
    if ((s?.due ?? 0) <= now) due++;
  }
  return { boxes, due, fresh, total: ids.length };
}

export function DeckStats({ ids, state, now }: { ids: string[]; state: Record<string, FlashcardState>; now: number }) {
  const s = deckStats(ids, state, now);
  const max = Math.max(1, ...s.boxes);
  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Cards" value={s.total} />
        <Stat label="Due now" value={s.due} tone={s.due ? 'accent' : 'ok'} />
        <Stat label="New" value={s.fresh} />
      </div>
      <div className="mt-4">
        <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted">Leitner boxes</div>
        <div className="flex h-24 items-end gap-1.5" role="list" aria-label="Cards per Leitner box">
          {s.boxes.map((n, i) => (
            <div key={i} role="listitem" className="flex flex-1 flex-col items-center gap-1" aria-label={`Box ${i}: ${n} cards, interval ${LEITNER_DAYS[i]} days`}>
              <span className="font-mono text-[10px] tabular-nums text-ink">{n}</span>
              <div className="w-full rounded-t bg-accent/70" style={{ height: `${(n / max) * 56}px`, minHeight: n ? 2 : 0 }} />
              <span className="text-[10px] text-muted">B{i}</span>
            </div>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-muted">
          Review intervals: {LEITNER_DAYS.map((d, i) => `B${i} ${d}d`).join(' · ')}. “Again” returns a card to box 0.
        </p>
      </div>
    </div>
  );
}
