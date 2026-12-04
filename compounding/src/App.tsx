import { useEffect, useState } from 'react';
import { useStore } from './lib/store';
import { SheetHost } from './components/sheet';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { ChoiceScreen } from './screens/Choice';
import { Report } from './screens/Report';
import { My } from './screens/My';
import { openRecord } from './screens/RecordSheet';

export type Tab = 'home' | 'choice' | 'report' | 'my';
const TABS: Tab[] = ['home', 'choice', 'report', 'my'];
const read = (): Tab => { const h = location.hash.slice(1) as Tab; return TABS.includes(h) ? h : 'home'; };

const ICON: Record<Tab, JSX.Element> = {
  home: <path d="M4 10.5L12 4l8 6.5V20H15v-5.5H9V20H4z" />,
  choice: <><path d="M12 4v16M8 20h8M5 7h14" /><path d="M5 7l-2.5 6a2.5 2.5 0 0 0 5 0z" /><path d="M19 7l-2.5 6a2.5 2.5 0 0 0 5 0z" /></>,
  report: <path d="M5 20V12M12 20V5M19 20v-9" />,
  my: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.2-3.6 4-5 7-5s5.8 1.4 7 5" /></>,
};
const LABEL: Record<Tab, string> = { home: '홈', choice: '선택', report: '리포트', my: '마이' };

export default function App() {
  const profile = useStore((s) => s.profile);
  const [tab, setTab] = useState<Tab>(read);
  const [editing, setEditing] = useState(false);
  useEffect(() => { const f = () => setTab(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const go = (t: Tab) => { if (location.hash !== `#${t}`) location.hash = t; setTab(t); scrollTo({ top: 0 }); };

  if (!profile.onboarded || editing) {
    return (
      <div className="mx-auto max-w-[520px]">
        <Onboarding initial={profile} editing={editing} onDone={() => { setEditing(false); go(editing ? 'my' : 'home'); }} />
        <SheetHost />
      </div>
    );
  }

  const NavBtn = ({ t }: { t: Tab }) => (
    <button onClick={() => go(t)} aria-current={tab === t ? 'page' : undefined} className={`flex-1 h-[62px] flex flex-col items-center justify-center gap-1 ${tab === t ? 'text-ink' : 'text-faint'}`}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={tab === t ? 2.1 : 1.8} strokeLinecap="round" strokeLinejoin="round">{ICON[t]}</svg>
      <span className={`text-[11px] ${tab === t ? 'font-semibold' : ''}`}>{LABEL[t]}</span>
    </button>
  );

  return (
    <div className="mx-auto max-w-[520px] min-h-dvh px-5 pt-[env(safe-area-inset-top)] pb-[calc(90px+env(safe-area-inset-bottom))]">
      {tab === 'home' && <Home go={go} />}
      {tab === 'choice' && <ChoiceScreen />}
      {tab === 'report' && <Report />}
      {tab === 'my' && <My editProfile={() => setEditing(true)} />}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur border-t border-line/70 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-[520px] flex items-center px-2">
          <NavBtn t="home" /><NavBtn t="choice" />
          <div className="flex-1 flex justify-center">
            <button onClick={() => openRecord()} aria-label="오늘의 가치 기록" className="w-12 h-12 rounded-full bg-sage-deep text-white grid place-items-center shadow-md active:scale-95 transition-transform">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </button>
          </div>
          <NavBtn t="report" /><NavBtn t="my" />
        </div>
      </nav>
      <SheetHost />
    </div>
  );
}
