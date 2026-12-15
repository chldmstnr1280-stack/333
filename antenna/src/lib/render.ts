import { BODY_H, BODY_W, fillBody, guidePaths, strokeBody, type Side } from './body';
import { SENSATION_MAP, hexToRgb, type SensationId } from './sensations';
import type { Stroke } from './types';

/** screen(CSS px) = body * k + o */
export interface View { k: number; ox: number; oy: number }

export function fitView(w: number, h: number, pad = 0.9): View {
  const k = Math.min(w / BODY_W, h / BODY_H) * pad;
  return { k, ox: (w - BODY_W * k) / 2, oy: (h - BODY_H * k) / 2 };
}

export function brushAlpha(intensity: number) {
  return 0.2 + 0.055 * Math.max(1, Math.min(10, intensity));
}

// ── 붓 스프라이트 (부드러운 수채 원형) ─────────────────
const sprites = new Map<string, HTMLCanvasElement>();
function sprite(color: string): HTMLCanvasElement {
  let c = sprites.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 96;
  const x = c.getContext('2d')!;
  const [r, g, b] = hexToRgb(color);
  const grd = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  grd.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grd.addColorStop(0.45, `rgba(${r},${g},${b},0.9)`);
  grd.addColorStop(0.75, `rgba(${r},${g},${b},0.45)`);
  grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = grd;
  x.fillRect(0, 0, 96, 96);
  sprites.set(color, c);
  return c;
}

export function strokeColor(s: Stroke) {
  return s.tool === 'eraser' || !s.sensation ? '#000000' : SENSATION_MAP[s.sensation].color;
}

/** 점을 따라 일정 간격으로 붓 도장을 찍는다(신체 좌표계 기준 ctx). */
export class DabWriter {
  private last: [number, number] | null = null;
  private img: HTMLCanvasElement;
  constructor(private ctx: CanvasRenderingContext2D, private r: number, color: string) {
    this.img = sprite(color);
  }
  private dab(x: number, y: number) {
    const d = this.r * 2;
    this.ctx.drawImage(this.img, x - this.r, y - this.r, d, d);
  }
  add(x: number, y: number) {
    if (!this.last) {
      this.dab(x, y);
      this.last = [x, y];
      return;
    }
    const [lx, ly] = this.last;
    const dist = Math.hypot(x - lx, y - ly);
    const step = Math.max(0.6, this.r * 0.22);
    if (dist < step) return;
    const n = Math.floor(dist / step);
    for (let i = 1; i <= n; i++) {
      const t = (i * step) / dist;
      this.dab(lx + (x - lx) * t, ly + (y - ly) * t);
    }
    const t = (n * step) / dist;
    this.last = [lx + (x - lx) * t, ly + (y - ly) * t];
  }
}

export function setBodyTransform(ctx: CanvasRenderingContext2D, v: View, dpr: number) {
  ctx.setTransform(v.k * dpr, 0, 0, v.k * dpr, v.ox * dpr, v.oy * dpr);
}

function drawStrokeTo(ctx: CanvasRenderingContext2D, s: Stroke) {
  const w = new DabWriter(ctx, (s.size * BODY_W) / 2, strokeColor(s));
  const p = s.points;
  for (let i = 0; i < p.length; i += 2) w.add(p[i] * BODY_W, p[i + 1] * BODY_H);
}

export function ensureSize(c: HTMLCanvasElement, w: number, h: number) {
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  } else {
    const x = c.getContext('2d')!;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, w, h);
  }
}

/** 한 획을 레이어에 합성 */
export function compositeStroke(layer: CanvasRenderingContext2D, temp: HTMLCanvasElement, s: Stroke, alphaScale = 1) {
  layer.save();
  layer.setTransform(1, 0, 0, 1, 0, 0);
  if (s.tool === 'eraser') {
    layer.globalCompositeOperation = 'destination-out';
    layer.globalAlpha = 1;
  } else {
    layer.globalCompositeOperation = 'source-over';
    layer.globalAlpha = brushAlpha(s.intensity) * alphaScale;
  }
  layer.drawImage(temp, 0, 0);
  layer.restore();
}

let maskCache: { key: string; c: HTMLCanvasElement } | null = null;
function bodyMask(w: number, h: number, v: View, dpr: number) {
  const key = `${w}x${h}|${v.k}|${v.ox}|${v.oy}|${dpr}`;
  if (maskCache?.key === key) return maskCache.c;
  const c = maskCache?.c ?? document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d')!;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, w, h);
  setBodyTransform(x, v, dpr);
  x.fillStyle = '#000';
  fillBody(x);
  maskCache = { key, c };
  return c;
}

export function clipToBody(ctx: CanvasRenderingContext2D, v: View, dpr: number) {
  const mask = bodyMask(ctx.canvas.width, ctx.canvas.height, v, dpr);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.globalAlpha = 1;
  ctx.drawImage(mask, 0, 0);
  ctx.restore();
}

/**
 * 획 그룹(기록 단위)들을 layer 캔버스에 렌더링.
 * 지우개는 같은 그룹 안의 획에만 적용된다.
 */
export function renderGroups(
  layer: HTMLCanvasElement,
  groups: Stroke[][],
  side: Side,
  v: View,
  dpr: number,
  opts: { groupAlpha?: number; alphaScale?: number } = {},
) {
  const lctx = layer.getContext('2d')!;
  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.clearRect(0, 0, layer.width, layer.height);
  const temp = document.createElement('canvas');
  temp.width = layer.width;
  temp.height = layer.height;
  const tctx = temp.getContext('2d')!;
  const single = groups.length === 1;
  let gcanvas: HTMLCanvasElement | null = null;
  let gctx: CanvasRenderingContext2D | null = null;
  if (!single) {
    gcanvas = document.createElement('canvas');
    gcanvas.width = layer.width;
    gcanvas.height = layer.height;
    gctx = gcanvas.getContext('2d')!;
  }
  for (const g of groups) {
    const target = single ? lctx : gctx!;
    if (!single) {
      gctx!.setTransform(1, 0, 0, 1, 0, 0);
      gctx!.clearRect(0, 0, gcanvas!.width, gcanvas!.height);
    }
    for (const s of g) {
      if (s.side !== side) continue;
      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.clearRect(0, 0, temp.width, temp.height);
      setBodyTransform(tctx, v, dpr);
      drawStrokeTo(tctx, s);
      compositeStroke(target, temp, s, opts.alphaScale ?? 1);
    }
    if (!single) {
      lctx.save();
      lctx.globalAlpha = opts.groupAlpha ?? 0.6;
      lctx.drawImage(gcanvas!, 0, 0);
      lctx.restore();
    }
  }
  clipToBody(lctx, v, dpr);
}

/** 실루엣과 배경, 칠해진 레이어를 하나로 그린다 */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  v: View,
  dpr: number,
  side: Side,
  layer: HTMLCanvasElement | null,
  opts: { halo?: boolean; marks?: Stroke[] | null; orientation?: boolean; layerView?: View } = {},
) {
  const c = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, c.width, c.height);
  setBodyTransform(ctx, v, dpr);
  if (opts.halo) {
    ctx.save();
    ctx.strokeStyle = 'rgba(168,184,165,0.55)';
    ctx.lineWidth = 0.6;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.ellipse(100, 200, 92, 190, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(100, 230, 104, 214, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }
  // 외곽선(합집합 효과: 두껍게 칠한 뒤 내부를 채움)
  ctx.save();
  ctx.strokeStyle = '#CDBFAE';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  strokeBody(ctx);
  ctx.fillStyle = '#FDFAF4';
  fillBody(ctx);
  ctx.restore();
  if (layer) {
    ctx.save();
    const lv = opts.layerView;
    if (lv && (lv.k !== v.k || lv.ox !== v.ox || lv.oy !== v.oy)) {
      const s = v.k / lv.k;
      ctx.setTransform(s, 0, 0, s, (v.ox - lv.ox * s) * dpr, (v.oy - lv.oy * s) * dpr);
    } else {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  }
  ctx.save();
  setBodyTransform(ctx, v, dpr);
  ctx.strokeStyle = 'rgba(160,145,125,0.28)';
  ctx.lineWidth = 0.7;
  ctx.lineCap = 'round';
  for (const d of guidePaths(side)) ctx.stroke(new Path2D(d));
  if (side === 'front') {
    // 얼굴 방향 표시(앞면)
    ctx.fillStyle = 'rgba(160,145,125,0.35)';
    ctx.beginPath();
    ctx.arc(93, 38, 0.9, 0, Math.PI * 2);
    ctx.arc(107, 38, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  if (opts.orientation) {
    ctx.fillStyle = 'rgba(125,129,120,0.7)';
    ctx.font = '7px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    const leftLabel = side === 'front' ? '오른쪽' : '왼쪽';
    const rightLabel = side === 'front' ? '왼쪽' : '오른쪽';
    ctx.fillText(leftLabel, 22, 300);
    ctx.fillText(rightLabel, 178, 300);
  }
  if (opts.marks) drawMarks(ctx, opts.marks, side);
  ctx.restore();
}

/** 색 대신 글자로도 구분할 수 있는 감각 표시 */
function drawMarks(ctx: CanvasRenderingContext2D, strokes: Stroke[], side: Side) {
  const placed: { x: number; y: number; id: SensationId }[] = [];
  for (const s of strokes) {
    if (s.side !== side || s.tool !== 'brush' || !s.sensation || s.points.length < 2) continue;
    let sx = 0, sy = 0;
    const n = s.points.length / 2;
    for (let i = 0; i < s.points.length; i += 2) {
      sx += s.points[i];
      sy += s.points[i + 1];
    }
    const x = (sx / n) * BODY_W;
    const y = (sy / n) * BODY_H;
    if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < (p.id === s.sensation ? 26 : 13))) continue;
    placed.push({ x, y, id: s.sensation });
  }
  ctx.font = 'bold 6.5px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of placed) {
    const sen = SENSATION_MAP[p.id];
    ctx.fillStyle = 'rgba(255,252,246,0.92)';
    ctx.strokeStyle = sen.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2F3A33';
    ctx.fillText(sen.mark, p.x, p.y + 0.3);
  }
}

// ── 면적(커버리지) 계산 ───────────────────────────────
const CW = 80;
const CH = 180;
let maskCount = 0;
function bodyMaskCount() {
  if (maskCount) return maskCount;
  const c = document.createElement('canvas');
  c.width = CW;
  c.height = CH;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.setTransform(CW / BODY_W, 0, 0, CH / BODY_H, 0, 0);
  fillBody(x);
  const d = x.getImageData(0, 0, CW, CH).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++;
  maskCount = n;
  return n;
}

/** 감각별로 칠해진 면적 비율(앞+뒤 합산, 0~1) */
export function coverage(strokes: Stroke[]): Partial<Record<SensationId, number>> {
  const out: Partial<Record<SensationId, number>> = {};
  const ids = [...new Set(strokes.filter((s) => s.tool === 'brush' && s.sensation).map((s) => s.sensation!))];
  if (!ids.length) return out;
  const total = bodyMaskCount() * 2;
  const v: View = { k: CW / BODY_W, ox: 0, oy: 0 };
  const layer = document.createElement('canvas');
  layer.width = CW;
  layer.height = Math.ceil(BODY_H * v.k);
  layer.getContext('2d', { willReadFrequently: true });
  for (const id of ids) {
    let px = 0;
    for (const side of ['front', 'back'] as Side[]) {
      const relevant = strokes
        .filter((s) => s.side === side && (s.tool === 'eraser' || s.sensation === id))
        .map((s) => (s.tool === 'brush' ? { ...s, intensity: 10 } : s));
      if (!relevant.some((s) => s.tool === 'brush')) continue;
      renderGroups(layer, [relevant], side, v, 1);
      const d = layer.getContext('2d')!.getImageData(0, 0, layer.width, layer.height).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 50) px++;
    }
    out[id] = Math.min(1, px / total);
  }
  return out;
}
