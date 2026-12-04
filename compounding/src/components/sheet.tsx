import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';

type Render = (close: () => void) => ReactNode;
interface Entry { id: number; render: Render; title?: string; closing?: boolean }
let stack: Entry[] = [];
let toastMsg: { text: string; id: number } | null = null;
let seq = 0;
const ls = new Set<() => void>();
const emit = () => ls.forEach((l) => l());
const sub = (l: () => void) => { ls.add(l); return () => { ls.delete(l); }; };

export function openSheet(render: Render, title?: string) { stack = [...stack, { id: ++seq, render, title }]; emit(); }
function closeSheet(id: number) {
  stack = stack.map((e) => (e.id === id ? { ...e, closing: true } : e)); emit();
  setTimeout(() => { stack = stack.filter((e) => e.id !== id); emit(); }, 200);
}
export function toast(text: string) {
  const id = ++seq; toastMsg = { text, id }; emit();
  setTimeout(() => { if (toastMsg?.id === id) { toastMsg = null; emit(); } }, 2200);
}
export function confirmSheet(message: string, ok = '확인', danger = false): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false;
    openSheet((close) => (
      <div>
        <p className="text-[16px] leading-relaxed whitespace-pre-line pt-1">{message}</p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button className="btn-sub" onClick={() => { done = true; resolve(false); close(); }}>취소</button>
          <button className={danger ? 'btn-main !bg-[#C0634F]' : 'btn-main'} onClick={() => { done = true; resolve(true); close(); }}>{ok}</button>
        </div>
        <OnUnmount fn={() => { if (!done) resolve(false); }} />
      </div>
    ));
  });
}
function OnUnmount({ fn }: { fn: () => void }) { useEffect(() => fn, []); return null; } // eslint-disable-line react-hooks/exhaustive-deps

export function SheetHost() {
  const s = useSyncExternalStore(sub, () => stack);
  const t = useSyncExternalStore(sub, () => toastMsg);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && stack.length) closeSheet(stack[stack.length - 1].id); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  useEffect(() => { document.body.style.overflow = s.length ? 'hidden' : ''; }, [s.length]);
  return (
    <>
      {s.map((e) => <Frame key={e.id} e={e} onClose={() => closeSheet(e.id)} />)}
      {t && <div role="status" className="fixed z-[100] left-1/2 -translate-x-1/2 bottom-[calc(96px+env(safe-area-inset-bottom))] px-5 py-3 rounded-2xl bg-ink text-bg text-[14px] shadow-lg toast-in whitespace-nowrap">{t.text}</div>}
    </>
  );
}
function Frame({ e, onClose }: { e: Entry; onClose: () => void }) {
  const [shown, setShown] = useState(false);
  useEffect(() => { const r = requestAnimationFrame(() => setShown(true)); return () => cancelAnimationFrame(r); }, []);
  const open = shown && !e.closing;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
      <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[520px] rounded-t-[24px] bg-surface transition-transform duration-200 ease-out ${open ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="flex items-center justify-between px-5 pt-3">
          <span className="w-8" /><span className="h-1 w-10 rounded-full bg-line" />
          <button onClick={onClose} className="w-8 h-8 -mr-2 grid place-items-center text-muted" aria-label="닫기">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {e.title && <h2 className="px-6 pb-2 text-[20px] font-bold">{e.title}</h2>}
        <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(24px+env(safe-area-inset-bottom))] max-h-[calc(100dvh-110px)]">{e.render(onClose)}</div>
      </div>
    </div>
  );
}
