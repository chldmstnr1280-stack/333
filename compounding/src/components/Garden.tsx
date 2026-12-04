import { CATS, type Cat } from '../lib/values';
import { STAGE_NAMES, stageOf, type Stats } from '../lib/stats';
import { Plant } from './Plant';

/** 복리의 정원: 여섯 영역이 각각 다른 식물로 자란다. 기록이 없어도 시들지 않는다. */
export function Garden({ total, highlight, compact }: { total: Stats; highlight?: Cat[]; compact?: boolean }) {
  return (
    <div className="rounded-3xl overflow-hidden" style={{ background: 'linear-gradient(180deg, rgb(var(--sky)) 0%, rgb(var(--surface)) 75%)' }}>
      <div className="grid grid-cols-3 px-2 pt-3 pb-2">
        {CATS.map((c) => {
          const st = stageOf(total[c.key].count);
          const hi = highlight?.includes(c.key);
          return (
            <div key={c.key} className="relative flex flex-col items-center">
              {hi && <span className="sparkle absolute top-2 text-gold-deep text-lg pointer-events-none" aria-hidden>✦</span>}
              <div className={compact ? 'w-[84px] h-[96px]' : 'w-[96px] h-[112px]'}>
                <Plant cat={c.key} stage={st.stage} extra={st.extra} grow={hi} />
              </div>
              <div className="text-[12px] font-semibold -mt-1" style={{ color: c.color }}>{c.short}</div>
              {!compact && <div className="text-[11px] text-faint">{STAGE_NAMES[st.stage]} · {total[c.key].count}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
