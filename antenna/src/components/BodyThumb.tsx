import { useEffect, useRef } from 'react';
import { BODY_H, BODY_W, type Side } from '../lib/body';
import { drawScene, fitView, renderGroups } from '../lib/render';
import type { Stroke } from '../lib/types';

interface Props {
  strokes?: Stroke[];
  groups?: Stroke[][];
  side: Side;
  width: number;
  groupAlpha?: number;
  marks?: boolean;
  className?: string;
  label?: string;
}

export default function BodyThumb({ strokes, groups, side, width, groupAlpha, marks, className = '', label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const height = Math.round((width * BODY_H) / BODY_W);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const v = fitView(width, height, 0.96);
    const layer = document.createElement('canvas');
    layer.width = c.width;
    layer.height = c.height;
    const g = groups ?? [strokes ?? []];
    renderGroups(layer, g, side, v, dpr, { groupAlpha });
    const all = marks ? g.flat() : null;
    drawScene(c.getContext('2d')!, v, dpr, side, layer, { marks: all });
  }, [strokes, groups, side, width, height, groupAlpha, marks]);
  return (
    <canvas
      ref={ref}
      className={className}
      style={{ width, height }}
      role="img"
      aria-label={label ?? `${side === 'front' ? '앞면' : '뒷면'} 감각 지도`}
    />
  );
}
