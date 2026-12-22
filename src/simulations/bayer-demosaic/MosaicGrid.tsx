import type { KeyboardEvent } from 'react';
import { CHANNEL_NAMES, cfaColor, type CfaPattern, type Tap } from '@/lib/image/demosaic';

/**
 * Photosite grid: each cell is drawn in its filter colour with brightness =
 * measured value. Click or use arrow keys to select; taps used for the
 * reconstruction of the selected pixel are outlined.
 */
export default function MosaicGrid({ raw, size, max, pattern, sel, onSelect, taps, showLetters }: {
  raw: Float32Array;
  size: number;
  max: number;
  pattern: CfaPattern;
  sel: { x: number; y: number };
  onSelect: (x: number, y: number) => void;
  taps: Tap[];
  showLetters: boolean;
}) {
  const cell = 20;
  const onKey = (e: KeyboardEvent) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    onSelect(Math.min(size - 1, Math.max(0, sel.x + m[0])), Math.min(size - 1, Math.max(0, sel.y + m[1])));
  };
  const tapMap = new Map(taps.map((t) => [`${t.x},${t.y}`, t.weight]));
  const ownCh = cfaColor(pattern, sel.x, sel.y);
  return (
    <svg
      viewBox={`0 0 ${size * cell} ${size * cell}`}
      className="h-auto w-full max-w-[480px] rounded border border-line focus:outline-2 focus:outline-accent"
      tabIndex={0}
      role="application"
      aria-label={`Bayer mosaic ${size}×${size}, pattern ${pattern}. Selected photosite (${sel.x}, ${sel.y}) under a ${CHANNEL_NAMES[ownCh]} filter, value ${raw[sel.y * size + sel.x]}. Use arrow keys to move.`}
      onKeyDown={onKey}
    >
      {Array.from({ length: size * size }, (_, i) => {
        const x = i % size, y = Math.floor(i / size);
        const c = cfaColor(pattern, x, y);
        const v = Math.round((raw[i] / max) * 255);
        const rgb = [0, 0, 0];
        rgb[c] = v;
        const w = tapMap.get(`${x},${y}`);
        return (
          <g key={i} onClick={() => onSelect(x, y)} className="cursor-pointer">
            <rect x={x * cell} y={y * cell} width={cell} height={cell} fill={`rgb(${rgb.join(',')})`} stroke="var(--line)" strokeWidth={0.5} />
            {showLetters && (
              <text x={x * cell + cell / 2} y={y * cell + cell / 2 + 3.5} fontSize={9} textAnchor="middle" fill={v > 150 ? '#000' : '#fff'} pointerEvents="none">
                {CHANNEL_NAMES[c]}
              </text>
            )}
            {w !== undefined && !(x === sel.x && y === sel.y) && (
              <rect x={x * cell + 1.5} y={y * cell + 1.5} width={cell - 3} height={cell - 3} fill="none" stroke={w < 0 ? 'var(--bad)' : 'var(--accent)'} strokeWidth={2.5} strokeDasharray={w < 0 ? '3 2' : undefined} />
            )}
          </g>
        );
      })}
      <rect x={sel.x * cell + 1} y={sel.y * cell + 1} width={cell - 2} height={cell - 2} fill="none" stroke="var(--ink)" strokeWidth={3} pointerEvents="none" />
    </svg>
  );
}
