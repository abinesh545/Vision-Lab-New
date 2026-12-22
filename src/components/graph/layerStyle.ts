import type { GraphLayer } from '@/data/types';

/**
 * Visual encoding for graph layers. Only six semantic hues exist, so layers
 * that share a hue are distinguished by border style (solid / dashed) and by
 * their always-visible text label — colour is never the sole signal.
 */
export const LAYER_STYLE: Record<GraphLayer, { box: string; dot: string; cssVar: string; dashed?: boolean; short: string }> = {
  physical: { box: 'border-ok/70 bg-ok-soft', dot: 'bg-ok', cssVar: 'var(--ok)', short: 'PHYS' },
  electrical: { box: 'border-warn/70 bg-warn-soft', dot: 'bg-warn', cssVar: 'var(--warn)', short: 'ELEC' },
  digital: { box: 'border-accent/70 bg-accent-soft', dot: 'bg-accent', cssVar: 'var(--accent)', short: 'DIG' },
  hardware: { box: 'border-info/70 bg-info-soft', dot: 'bg-info', cssVar: 'var(--info)', short: 'HW' },
  firmware: { box: 'border-dashed border-info/70 bg-info-soft', dot: 'bg-info', cssVar: 'var(--info)', dashed: true, short: 'FW' },
  protocol: { box: 'border-bad/60 bg-bad-soft', dot: 'bg-bad', cssVar: 'var(--bad)', short: 'PROTO' },
  driver: { box: 'border-ink/40 bg-panel-2', dot: 'bg-ink', cssVar: 'var(--ink)', short: 'DRV' },
  sdk: { box: 'border-dashed border-ink/40 bg-panel-2', dot: 'bg-muted', cssVar: 'var(--muted)', dashed: true, short: 'SDK' },
  application: { box: 'border-dashed border-accent/70 bg-panel', dot: 'bg-accent', cssVar: 'var(--accent)', dashed: true, short: 'APP' },
};
