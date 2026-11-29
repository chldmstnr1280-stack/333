import { useState } from 'react';
import { addMonths, fmtMonth, monthDays, monthOf, today, weekday, WEEKDAYS } from '../lib/date';
import { holidayName } from '../lib/holidays';
import { Icon } from './ui';

/** 여러 날짜 선택용 미니 캘린더 */
export function MultiDatePicker({ value, onChange, initialMonth }: { value: string[]; onChange: (v: string[]) => void; initialMonth?: string }) {
  const [m, setM] = useState(initialMonth ?? monthOf(value[0] ?? today()));
  const days = monthDays(m);
  const pad = weekday(days[0]);
  const t = today();
  const toggle = (d: string) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort());
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <button type="button" className="w-9 h-9 grid place-items-center text-muted" onClick={() => setM(addMonths(m, -1))} aria-label="이전 달"><Icon.chevL /></button>
        <span className="font-semibold text-[15px]">{fmtMonth(m)}</span>
        <button type="button" className="w-9 h-9 grid place-items-center text-muted" onClick={() => setM(addMonths(m, 1))} aria-label="다음 달"><Icon.chevR /></button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] text-faint mb-1">
        {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: pad }, (_, i) => <span key={`p${i}`} />)}
        {days.map((d) => {
          const on = value.includes(d);
          const wd = weekday(d);
          const red = wd === 0 || holidayName(d);
          return (
            <button
              type="button"
              key={d}
              onClick={() => toggle(d)}
              className={`h-10 rounded-lg text-[14px] tabular-nums ${on ? 'bg-sage-deep text-white font-semibold' : 'bg-sunken/60'} ${!on && red ? 'text-minus' : ''} ${!on && wd === 6 ? 'text-[#5E7FA0]' : ''} ${d === t && !on ? 'ring-1 ring-sage' : ''}`}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
      <div className="flex justify-between items-center mt-2 text-xs text-muted">
        <span>{value.length}일 선택됨</span>
        {value.length > 0 && <button type="button" className="text-sage-deep" onClick={() => onChange([])}>선택 해제</button>}
      </div>
    </div>
  );
}
