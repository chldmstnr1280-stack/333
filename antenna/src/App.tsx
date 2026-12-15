import { useEffect } from 'react';
import { OverlayHost } from './components/overlay';
import { Icon } from './components/ui';
import { go, useNav, type Tab } from './lib/nav';
import { loadStore, useStore } from './lib/store';
import Care, { Session } from './screens/Care';
import Home, { Intro } from './screens/Home';
import Library from './screens/Library';
import MapScreen from './screens/MapScreen';
import Me from './screens/Me';
import PaintFlow from './screens/PaintFlow';
import { Compare, RecordView } from './screens/Records';

const TABS: { id: Tab; label: string; icon: 'home' | 'map' | 'leaf' | 'book' }[] = [
  { id: 'home', label: '홈', icon: 'home' },
  { id: 'map', label: '감각 지도', icon: 'map' },
  { id: 'care', label: '자기돌봄', icon: 'leaf' },
  { id: 'library', label: '도서관', icon: 'book' },
];

export default function App() {
  const ready = useStore((s) => s.ready);
  const onboarded = useStore((s) => s.meta.onboarded);
  const nav = useNav();
  useEffect(() => { loadStore(); }, []);

  if (!ready) return <div className="min-h-full bg-ivory" />;
  if (!onboarded) return <><Intro /><OverlayHost /></>;

  const top = nav.stack[nav.stack.length - 1];
  let screen = null;
  if (top) {
    switch (top.name) {
      case 'paint': screen = <PaintFlow key={nav.stack.length} mode={top.mode} sessionId={top.mode === 'after' ? top.sessionId : undefined} />; break;
      case 'record': screen = <RecordView key={top.id} id={top.id} />; break;
      case 'care': screen = <Care key={top.beforeId ?? 'none'} beforeId={top.beforeId} pushed />; break;
      case 'session': screen = <Session key={nav.stack.length} activityId={top.activityId} durationSec={top.durationSec} beforeId={top.beforeId} />; break;
      case 'compare': screen = <Compare key={top.sessionId} sessionId={top.sessionId} />; break;
      case 'me': screen = <Me />; break;
    }
  }

  return (
    <div className="min-h-full bg-ivory paper-bg">
      <main className="pb-24" aria-hidden={top ? true : undefined}>
        {nav.tab === 'home' && <Home />}
        {nav.tab === 'map' && <MapScreen />}
        {nav.tab === 'care' && <Care beforeId={null} />}
        {nav.tab === 'library' && <Library />}
      </main>
      {!top && (
        <nav className="safe-b fixed inset-x-0 bottom-0 z-20 border-t border-line/60 bg-paper/95 backdrop-blur" aria-label="주요 메뉴">
          <div className="mx-auto flex max-w-md">
            {TABS.map((t) => {
              const active = nav.tab === t.id;
              return (
                <button key={t.id} className={`flex h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[11.5px] ${active ? 'font-semibold text-forest' : 'text-faint'}`} aria-current={active ? 'page' : undefined} onClick={() => go.tab(t.id)}>
                  <Icon name={t.icon} size={23} strokeWidth={active ? 1.9 : 1.6} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
      {screen}
      <OverlayHost />
    </div>
  );
}
