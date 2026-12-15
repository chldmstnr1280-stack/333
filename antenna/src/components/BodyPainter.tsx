import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { BODY_H, BODY_W, type Side } from '../lib/body';
import {
  DabWriter, clipToBody, compositeStroke, drawScene, ensureSize, fitView, renderGroups, setBodyTransform, strokeColor, type View,
} from '../lib/render';
import type { SensationId } from '../lib/sensations';
import { uid, type Stroke } from '../lib/types';

export type Tool = 'brush' | 'eraser' | 'pan';

export interface PainterHandle {
  zoomBy: (f: number) => void;
  reset: () => void;
}

interface Props {
  side: Side;
  strokes: Stroke[];
  tool: Tool;
  sensation: SensationId;
  size: number; // body units (지름)
  intensity: number;
  showMarks: boolean;
  onStroke: (s: Stroke) => void;
  onZoom?: (zoom: number) => void;
}

const MAX_ZOOM = 5;
const r4 = (n: number) => Math.round(n * 10000) / 10000;

const BodyPainter = forwardRef<PainterHandle, Props>(function BodyPainter(props, ref) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const p = useRef(props);
  p.current = props;

  const st = useRef({
    w: 0, h: 0, dpr: 1,
    base: { k: 1, ox: 0, oy: 0 } as View,
    view: { k: 1, ox: 0, oy: 0 } as View,
    layerView: { k: 1, ox: 0, oy: 0 } as View,
    committed: null as HTMLCanvasElement | null,
    live: null as HTMLCanvasElement | null,
    temp: null as HTMLCanvasElement | null,
    pointers: new Map<number, { x: number; y: number }>(),
    drawing: null as null | { pid: number; pts: number[]; writer: DabWriter; stroke: Omit<Stroke, 'points'> },
    pinch: null as null | { d0: number; c0: { x: number; y: number }; v0: View },
    pan: null as null | { pid: number; x0: number; y0: number; v0: View },
    pending: null as string | null,
    raf: 0,
    staleTimer: 0,
    renderedFor: null as Stroke[] | null,
    renderedSide: null as Side | null,
  });

  const sideStrokes = () => p.current.strokes.filter((s) => s.side === p.current.side);

  function compose() {
    const s = st.current;
    s.raf = 0;
    const c = canvasRef.current;
    if (!c || !s.committed) return;
    const ctx = c.getContext('2d')!;
    const marks = p.current.showMarks ? p.current.strokes : null;
    if (s.drawing && s.live && s.temp) {
      const lctx = s.live.getContext('2d')!;
      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.clearRect(0, 0, s.live.width, s.live.height);
      lctx.drawImage(s.committed, 0, 0);
      compositeStroke(lctx, s.temp, { ...s.drawing.stroke, points: [] });
      clipToBody(lctx, s.view, s.dpr);
      drawScene(ctx, s.view, s.dpr, p.current.side, s.live, { halo: true, marks, orientation: true });
    } else {
      drawScene(ctx, s.view, s.dpr, p.current.side, s.committed, { halo: true, marks, orientation: true, layerView: s.layerView });
    }
  }
  function schedule() {
    const s = st.current;
    if (!s.raf) s.raf = requestAnimationFrame(compose);
  }
  function renderCommitted() {
    const s = st.current;
    if (!s.committed) return;
    renderGroups(s.committed, [sideStrokes()], p.current.side, s.view, s.dpr);
    s.layerView = { ...s.view };
    s.renderedFor = p.current.strokes;
    s.renderedSide = p.current.side;
    schedule();
  }
  function viewChanged(immediate = false) {
    const s = st.current;
    p.current.onZoom?.(s.view.k / s.base.k);
    schedule();
    clearTimeout(s.staleTimer);
    if (immediate) renderCommitted();
    else s.staleTimer = window.setTimeout(renderCommitted, 140);
  }
  function clampView(v: View): View {
    const s = st.current;
    const k = Math.min(Math.max(v.k, s.base.k), s.base.k * MAX_ZOOM);
    let { ox, oy } = v;
    const cx = ox + 100 * k, cy = oy + 225 * k;
    const mx = s.w * 0.1, my = s.h * 0.1;
    if (cx < mx) ox += mx - cx;
    if (cx > s.w - mx) ox -= cx - (s.w - mx);
    if (cy < my) oy += my - cy;
    if (cy > s.h - my) oy -= cy - (s.h - my);
    return { k, ox, oy };
  }
  function zoomAt(f: number, x: number, y: number, from?: View) {
    const s = st.current;
    const v0 = from ?? s.view;
    const k = Math.min(Math.max(v0.k * f, s.base.k), s.base.k * MAX_ZOOM);
    const bx = (x - v0.ox) / v0.k, by = (y - v0.oy) / v0.k;
    s.view = clampView({ k, ox: x - bx * k, oy: y - by * k });
  }

  useImperativeHandle(ref, () => ({
    zoomBy(f: number) {
      const s = st.current;
      zoomAt(f, s.w / 2, s.h / 2);
      viewChanged();
    },
    reset() {
      const s = st.current;
      s.view = { ...s.base };
      viewChanged(true);
    },
  }));

  // 크기 변화
  useEffect(() => {
    const wrap = wrapRef.current!;
    const c = canvasRef.current!;
    const s = st.current;
    s.committed = document.createElement('canvas');
    s.live = document.createElement('canvas');
    s.temp = document.createElement('canvas');
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width));
      const h = Math.max(1, Math.round(r.height));
      if (w === s.w && h === s.h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      s.w = w; s.h = h; s.dpr = dpr;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      for (const k of ['committed', 'live', 'temp'] as const) ensureSize(s[k]!, c.width, c.height);
      s.base = fitView(w, h, 0.92);
      s.view = { ...s.base };
      p.current.onZoom?.(1);
      renderCommitted();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(s.raf);
      clearTimeout(s.staleTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 획 데이터/면 변경 시 다시 렌더
  useEffect(() => {
    const s = st.current;
    if (!s.committed || !s.w) return;
    if (s.renderedSide === props.side && s.pending) {
      const prev = s.renderedFor ?? [];
      const next = props.strokes;
      if (next.length === prev.length + 1 && next[next.length - 1].id === s.pending && prev.every((x, i) => next[i] === x)) {
        s.pending = null;
        s.renderedFor = next;
        schedule();
        return;
      }
    }
    s.pending = null;
    renderCommitted();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.strokes, props.side]);

  useEffect(() => {
    schedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.showMarks]);

  // ── 포인터 처리 ─────────────────────────────────
  function local(e: React.PointerEvent | PointerEvent) {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function toBody(pt: { x: number; y: number }) {
    const v = st.current.view;
    return { x: (pt.x - v.ox) / v.k, y: (pt.y - v.oy) / v.k };
  }
  function cancelDrawing() {
    const s = st.current;
    if (!s.drawing) return;
    s.drawing = null;
    schedule();
  }
  function startDrawing(pid: number, pt: { x: number; y: number }) {
    const s = st.current;
    if (s.layerView.k !== s.view.k || s.layerView.ox !== s.view.ox || s.layerView.oy !== s.view.oy) {
      clearTimeout(s.staleTimer);
      renderCommitted();
    }
    const { tool, sensation, size, intensity, side } = p.current;
    const stroke: Omit<Stroke, 'points'> = {
      id: uid(),
      side,
      tool: tool === 'eraser' ? 'eraser' : 'brush',
      sensation: tool === 'eraser' ? null : sensation,
      size: r4(size / BODY_W),
      intensity,
      createdAt: Date.now(),
    };
    const tctx = s.temp!.getContext('2d')!;
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.clearRect(0, 0, s.temp!.width, s.temp!.height);
    setBodyTransform(tctx, s.view, s.dpr);
    const writer = new DabWriter(tctx, size / 2, strokeColor({ ...stroke, points: [] }));
    const b = toBody(pt);
    writer.add(b.x, b.y);
    s.drawing = { pid, pts: [b.x, b.y], writer, stroke };
    schedule();
  }
  function finishDrawing() {
    const s = st.current;
    const d = s.drawing;
    if (!d) return;
    s.drawing = null;
    const points: number[] = [];
    for (let i = 0; i < d.pts.length; i += 2) points.push(r4(d.pts[i] / BODY_W), r4(d.pts[i + 1] / BODY_H));
    const stroke: Stroke = { ...d.stroke, points };
    // 즉시 확정 레이어에 반영(깜빡임 방지)
    const cctx = s.committed!.getContext('2d')!;
    compositeStroke(cctx, s.temp!, stroke);
    clipToBody(cctx, s.view, s.dpr);
    s.pending = stroke.id;
    schedule();
    p.current.onStroke(stroke);
  }

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const s = st.current;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const pt = local(e);
    s.pointers.set(e.pointerId, pt);
    if (s.pointers.size === 1) {
      if (p.current.tool === 'pan') {
        s.pan = { pid: e.pointerId, x0: pt.x, y0: pt.y, v0: { ...s.view } };
      } else {
        startDrawing(e.pointerId, pt);
      }
    } else if (s.pointers.size === 2) {
      cancelDrawing();
      s.pan = null;
      const [a, b] = [...s.pointers.values()];
      s.pinch = { d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), c0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v0: { ...s.view } };
    }
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const s = st.current;
    if (!s.pointers.has(e.pointerId)) return;
    e.preventDefault();
    const pt = local(e);
    s.pointers.set(e.pointerId, pt);
    if (s.pinch && s.pointers.size >= 2) {
      const [a, b] = [...s.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const { v0, c0, d0 } = s.pinch;
      const k = Math.min(Math.max(v0.k * (d / d0), s.base.k), s.base.k * MAX_ZOOM);
      const bx = (c0.x - v0.ox) / v0.k, by = (c0.y - v0.oy) / v0.k;
      s.view = clampView({ k, ox: c.x - bx * k, oy: c.y - by * k });
      p.current.onZoom?.(s.view.k / s.base.k);
      schedule();
      return;
    }
    if (s.pan && s.pan.pid === e.pointerId) {
      const { v0, x0, y0 } = s.pan;
      s.view = clampView({ k: v0.k, ox: v0.ox + pt.x - x0, oy: v0.oy + pt.y - y0 });
      schedule();
      return;
    }
    const d = s.drawing;
    if (d && d.pid === e.pointerId) {
      const events = (e.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? [];
      const list = events.length ? events.map((ev) => local(ev)) : [pt];
      for (const q of list) {
        const b = toBody(q);
        const lx = d.pts[d.pts.length - 2], ly = d.pts[d.pts.length - 1];
        if (Math.hypot(b.x - lx, b.y - ly) < 0.6) continue;
        d.pts.push(b.x, b.y);
        d.writer.add(b.x, b.y);
      }
      schedule();
    }
  }
  function onUp(e: React.PointerEvent<HTMLCanvasElement>) {
    const s = st.current;
    if (!s.pointers.has(e.pointerId)) return;
    s.pointers.delete(e.pointerId);
    if (s.drawing && s.drawing.pid === e.pointerId) {
      if (e.type === 'pointercancel') cancelDrawing();
      else finishDrawing();
    }
    if (s.pan && s.pan.pid === e.pointerId) {
      s.pan = null;
      viewChanged(true);
    }
    if (s.pinch && s.pointers.size < 2) {
      s.pinch = null;
      viewChanged(true);
    }
  }
  function onWheel(e: React.WheelEvent<HTMLCanvasElement>) {
    const pt = local(e as unknown as PointerEvent);
    zoomAt(Math.exp(-e.deltaY * 0.0015), pt.x, pt.y);
    viewChanged();
  }

  return (
    <div ref={wrapRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block"
        style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', cursor: props.tool === 'pan' ? 'grab' : 'crosshair' }}
        role="img"
        aria-label={`${props.side === 'front' ? '앞면' : '뒷면'} 몸 지도. 손가락이나 마우스로 감각이 느껴지는 곳을 칠하세요.`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onLostPointerCapture={onUp}
        onWheel={onWheel}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  );
});

export default BodyPainter;
