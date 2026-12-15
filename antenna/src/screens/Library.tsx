import { useState } from 'react';
import { openSheet } from '../components/overlay';
import { Chip, Friend, Header, Icon, Swatch } from '../components/ui';
import { LIBRARY, LIB_CATEGORIES, type LibCard } from '../lib/library';

function Art({ card, size = 64 }: { card: LibCard; size?: number }) {
  if (card.character) return <Friend who={card.character} size={size} />;
  if (card.sensation) return <Swatch id={card.sensation} size={size * 0.8} />;
  return (
    <span className={`grid place-items-center rounded-full ${card.category === 'safety' ? 'bg-rose/40 text-[#9B5A55]' : 'bg-amber/30 text-[#9A7440]'}`} style={{ width: size * 0.8, height: size * 0.8 }}>
      <Icon name={card.category === 'safety' ? 'shield' : 'sparkle'} size={size * 0.4} />
    </span>
  );
}

function open(card: LibCard) {
  openSheet(() => (
    <article className="px-6 pb-8">
      <div className="flex flex-col items-center text-center">
        <Art card={card} size={96} />
        <h2 className="mt-3 font-serif text-[21px] font-bold text-forest">{card.title}</h2>
        <p className="mt-1 text-[13px] text-muted">{card.subtitle}</p>
      </div>
      <div className="mt-5 space-y-3 text-[14.5px] leading-[1.75] text-ink">
        {card.body.map((t, i) => <p key={i}>{t}</p>)}
      </div>
      {card.tip && <p className="mt-5 rounded-2xl bg-sage-soft p-4 text-[13.5px] leading-relaxed text-forest">{card.tip}</p>}
      <p className="mt-5 text-[11.5px] leading-relaxed text-faint">일반적인 교육 정보이며, 개인의 상태를 진단하거나 판단하지 않아요.</p>
    </article>
  ));
}

export default function Library() {
  const [cat, setCat] = useState<string>('all');
  const list = LIBRARY.filter((c) => cat === 'all' || c.category === cat);
  return (
    <div>
      <Header title="감각 도서관" />
      <div className="mx-auto max-w-md pb-8">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pb-1">
          {LIB_CATEGORIES.map((c) => <Chip key={c.id} className="shrink-0" active={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</Chip>)}
        </div>
        {(cat === 'all' || cat === 'friends') && (
          <section className="mx-5 mt-4 overflow-hidden rounded-[28px] p-5 text-center" style={{ background: 'linear-gradient(180deg,#E7E9DF,#F4EEE2)' }}>
            <div className="flex items-end justify-center gap-1">
              <div className="floaty"><Friend who="yunseul" size={64} /></div>
              <div className="floaty" style={{ animationDelay: '1.2s' }}><Friend who="nubi" size={72} /></div>
              <div className="floaty" style={{ animationDelay: '2.4s' }}><Friend who="oni" size={64} /></div>
            </div>
            <p className="mt-3 font-serif text-[16px] text-forest">윤슬 · 누비 · 온이</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">몸과 마음의 이야기를 쉽게 전해주는 안테나 숲의 친구들이에요.<br />실제 호르몬 수치를 나타내지 않는, 이해를 돕기 위한 비유예요.</p>
          </section>
        )}
        <ul className="mt-4 space-y-3 px-5">
          {list.map((c) => (
            <li key={c.id}>
              <button className="flex w-full items-center gap-4 rounded-3xl border border-line/70 bg-paper p-3 pr-4 text-left shadow-[0_2px_10px_rgba(120,100,70,.05)] active:bg-mist" onClick={() => open(c)}>
                <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-2xl bg-ivory"><Art card={c} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-ink">{c.title}</span>
                  <span className="mt-0.5 block text-[12.5px] text-muted">{c.subtitle}</span>
                </span>
                <Icon name="chevron" size={18} className="text-faint" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
