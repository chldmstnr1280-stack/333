import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

interface Layer {
  id: number;
  render: (close: () => void) => ReactNode;
  kind: 'sheet' | 'dialog';
}

let layers: Layer[] = [];
let toastMsg: { id: number; text: string } | null = null;
let seq = 1;
const ls = new Set<() => void>();
const emit = () => ls.forEach((l) => l());
const sub = (l: () => void) => {
  ls.add(l);
  return () => ls.delete(l);
};

export function openSheet(render: (close: () => void) => ReactNode, kind: 'sheet' | 'dialog' = 'sheet') {
  const id = seq++;
  layers = [...layers, { id, render, kind }];
  emit();
  return () => closeLayer(id);
}
function closeLayer(id: number) {
  layers = layers.filter((l) => l.id !== id);
  emit();
}
export function toast(text: string) {
  const id = seq++;
  toastMsg = { id, text };
  emit();
  setTimeout(() => {
    if (toastMsg?.id === id) {
      toastMsg = null;
      emit();
    }
  }, 2400);
}

export function confirmDialog(opts: { title: string; message?: string; ok: string; danger?: boolean; cancel?: string }) {
  return new Promise<boolean>((resolve) => {
    openSheet(
      (close) => (
        <div className="p-6 text-center">
          <h3 className="text-[17px] font-semibold text-forest">{opts.title}</h3>
          {opts.message && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{opts.message}</p>}
          <div className="mt-6 flex gap-2">
            <button className="h-12 flex-1 rounded-2xl bg-mist text-[15px] font-medium text-ink" onClick={() => { close(); resolve(false); }}>
              {opts.cancel ?? '취소'}
            </button>
            <button
              className={`h-12 flex-1 rounded-2xl text-[15px] font-semibold text-white ${opts.danger ? 'bg-[#B5655A]' : 'bg-sage-deep'}`}
              onClick={() => { close(); resolve(true); }}
            >
              {opts.ok}
            </button>
          </div>
        </div>
      ),
      'dialog',
    );
  });
}

export function OverlayHost() {
  const snap = useSyncExternalStore(sub, () => layers);
  const t = useSyncExternalStore(sub, () => toastMsg);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && layers.length) closeLayer(layers[layers.length - 1].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      {snap.map((l) => (
        <div key={l.id} className="fixed inset-0 z-50 flex items-end justify-center fade-in" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-[#27443A]/30" onClick={() => closeLayer(l.id)} />
          {l.kind === 'dialog' ? (
            <div className="relative mb-[max(24px,env(safe-area-inset-bottom))] w-[calc(100%-32px)] max-w-sm rounded-3xl bg-paper shadow-xl fade-up sm:mb-auto sm:mt-auto">
              {l.render(() => closeLayer(l.id))}
            </div>
          ) : (
            <div className="relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-paper shadow-2xl sheet-up safe-b">
              <div className="sticky top-0 z-10 flex justify-center bg-paper pb-1 pt-2">
                <div className="h-1 w-10 rounded-full bg-line" />
              </div>
              {l.render(() => closeLayer(l.id))}
            </div>
          )}
        </div>
      ))}
      {t && (
        <div className="pointer-events-none fixed inset-x-0 bottom-28 z-[60] flex justify-center px-6">
          <div key={t.id} className="rounded-full bg-forest/90 px-5 py-3 text-sm text-white shadow-lg fade-up" role="status">
            {t.text}
          </div>
        </div>
      )}
    </>
  );
}
