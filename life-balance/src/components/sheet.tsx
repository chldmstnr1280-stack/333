import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';

type Render = (close: () => void) => ReactNode;
interface Entry {
  id: number;
  render: Render;
  title?: string;
  closing?: boolean;
}

let stack: Entry[] = [];
let seq = 0;
const ls = new Set<() => void>();
const emit = () => ls.forEach((l) => l());

export function openSheet(render: Render, title?: string) {
  stack = [...stack, { id: ++seq, render, title }];
  emit();
}
export function closeTop() {
  const top = stack[stack.length - 1];
  if (top) closeSheet(top.id);
}
function closeSheet(id: number) {
  stack = stack.map((e) => (e.id === id ? { ...e, closing: true } : e));
  emit();
  setTimeout(() => {
    stack = stack.filter((e) => e.id !== id);
    emit();
  }, 180);
}

let toastMsg: { text: string; id: number } | null = null;
export function toast(text: string) {
  toastMsg = { text, id: ++seq };
  emit();
  const id = toastMsg.id;
  setTimeout(() => {
    if (toastMsg?.id === id) {
      toastMsg = null;
      emit();
    }
  }, 2200);
}

/** 확인 다이얼로그 */
export function confirmSheet(message: string, opts: { ok?: string; danger?: boolean } = {}): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false;
    openSheet((close) => (
      <div className="pb-2">
        <p className="text-[15px] leading-relaxed whitespace-pre-line pt-1">{message}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button className="btn-ghost h-12" onClick={() => { done = true; resolve(false); close(); }}>취소</button>
          <button className={`h-12 rounded-xl font-semibold text-white ${opts.danger ? 'bg-minus' : 'bg-sage-deep'}`} onClick={() => { done = true; resolve(true); close(); }}>
            {opts.ok ?? '확인'}
          </button>
        </div>
        <Cleanup onUnmount={() => { if (!done) resolve(false); }} />
      </div>
    ));
  });
}
function Cleanup({ onUnmount }: { onUnmount: () => void }) {
  useEffect(() => onUnmount, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export function SheetHost() {
  const snap = useSyncExternalStore(
    (l) => { ls.add(l); return () => ls.delete(l); },
    () => stack,
  );
  const t = useSyncExternalStore(
    (l) => { ls.add(l); return () => ls.delete(l); },
    () => toastMsg,
  );
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeTop();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    document.body.style.overflow = snap.length ? 'hidden' : '';
  }, [snap.length]);
  return (
    <>
      {snap.map((e, i) => (
        <SheetFrame key={e.id} entry={e} depth={snap.length - 1 - i} onClose={() => closeSheet(e.id)} />
      ))}
      {t && (
        <div className="fixed left-1/2 -translate-x-1/2 z-[100] bottom-[calc(96px+env(safe-area-inset-bottom))] px-4 py-2.5 rounded-full bg-ink text-bg text-sm shadow-lg anim-fade" role="status">
          {t.text}
        </div>
      )}
    </>
  );
}

function SheetFrame({ entry, onClose, depth }: { entry: Entry; onClose: () => void; depth: number }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const open = shown && !entry.closing;
  return (
    <div className="fixed inset-0 z-50" aria-modal="true" role="dialog">
      <div className={`absolute inset-0 bg-black/35 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
      <div
        className={`absolute bottom-0 left-1/2 w-full max-w-[560px] -translate-x-1/2 rounded-t-[22px] bg-surface shadow-2xl transition-transform duration-200 ease-out ${open ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ maxHeight: `calc(100dvh - ${28 + depth * 8}px)` }}
      >
        <div className="flex items-center justify-between px-5 pt-2.5">
          <div className="w-8" />
          <div className="h-1 w-10 rounded-full bg-line" />
          <button onClick={onClose} className="w-8 h-8 -mr-2 grid place-items-center text-muted" aria-label="닫기">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {entry.title && <h2 className="px-5 pt-0.5 pb-2 text-[17px] font-semibold">{entry.title}</h2>}
        <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(20px+env(safe-area-inset-bottom))]" style={{ maxHeight: `calc(100dvh - ${90 + depth * 8}px)` }}>
          {entry.render(onClose)}
        </div>
      </div>
    </div>
  );
}
