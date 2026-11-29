import { useEffect, useState } from 'react';
import { useStore } from './data/store';
import { SheetHost } from './components/sheet';
import { Icon } from './components/ui';
import { openQuickAdd } from './components/open';
import { Home } from './screens/Home';
import { CalendarScreen } from './screens/Calendar';
import { Assets } from './screens/Assets';
import { ConditionScreen } from './screens/Condition';
import { ReportScreen } from './screens/Report';
import { SettingsScreen } from './screens/Settings';
import { today } from './lib/date';

export type Tab = 'home' | 'calendar' | 'assets' | 'condition' | 'report' | 'settings';
const TABS: { key: Tab; label: string; icon: JSX.Element }[] = [
  { key: 'home', label: '홈', icon: <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /> },
  { key: 'calendar', label: '캘린더', icon: <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4" /></> },
  { key: 'assets', label: '자산', icon: <><rect x="3" y="6" width="18" height="14" rx="2.5" /><path d="M16 13h2M3 10h18" /></> },
  { key: 'condition', label: '컨디션', icon: <path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z" /> },
  { key: 'report', label: '리포트', icon: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /> },
];

const readHash = (): Tab => {
  const h = location.hash.replace('#/', '') as Tab;
  return ['home', 'calendar', 'assets', 'condition', 'report', 'settings'].includes(h) ? h : 'home';
};

export default function App() {
  const ready = useStore((s) => s.ready);
  const theme = useStore((s) => s.settings.theme);
  const [tab, setTab] = useState<Tab>(readHash);
  const [calDate, setCalDate] = useState<string>(today());

  useEffect(() => {
    const on = () => setTab(readHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#161715' : '#FAF8F3');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  const go = (t: Tab) => {
    if (location.hash !== `#/${t}`) location.hash = `#/${t}`;
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  if (!ready) return <div className="min-h-dvh grid place-items-center text-muted text-sm">불러오는 중…</div>;

  return (
    <div className="mx-auto max-w-[560px] min-h-dvh pb-[calc(84px+env(safe-area-inset-bottom))]">
      <main className="px-4 pt-[calc(12px+env(safe-area-inset-top))]">
        {tab === 'home' && <Home go={go} openDay={(d) => { setCalDate(d); go('calendar'); }} />}
        {tab === 'calendar' && <CalendarScreen selected={calDate} setSelected={setCalDate} />}
        {tab === 'assets' && <Assets />}
        {tab === 'condition' && <ConditionScreen />}
        {tab === 'report' && <ReportScreen />}
        {tab === 'settings' && <SettingsScreen back={() => go('home')} />}
      </main>

      <button
        onClick={() => openQuickAdd(tab === 'calendar' ? calDate : undefined)}
        className="fixed z-40 right-[max(16px,calc(50%-264px))] bottom-[calc(76px+env(safe-area-inset-bottom))] w-14 h-14 rounded-full bg-sage-deep text-white shadow-lg shadow-black/15 grid place-items-center active:scale-95 transition-transform"
        aria-label="빠른 기록"
      >
        <Icon.plus size={26} />
      </button>

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur border-t border-line/80 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-[560px] grid grid-cols-5">
          {TABS.map((t) => {
            const on = tab === t.key;
            return (
              <button key={t.key} onClick={() => go(t.key)} className={`h-[60px] flex flex-col items-center justify-center gap-1 ${on ? 'text-sage-deep' : 'text-faint'}`} aria-current={on ? 'page' : undefined}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2 : 1.7} strokeLinecap="round" strokeLinejoin="round">{t.icon}</svg>
                <span className={`text-[10.5px] ${on ? 'font-semibold' : ''}`}>{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
      <SheetHost />
    </div>
  );
}
