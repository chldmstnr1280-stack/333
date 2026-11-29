import { useRef } from 'react';
import type { CalKey } from '../data/types';
import { CAL_LABELS, CAL_ORDER, DEFAULT_COLORS } from '../data/defaults';
import { resetAll, restore, updateSettings, useStore } from '../data/store';
import { exportCSV, exportJSON, readBackup } from '../lib/backup';
import { buildSample } from '../lib/sample';
import { won } from '../lib/format';
import { Divided, Icon, MoneyInput, NumInput, Panel, Row, Section, Segmented } from '../components/ui';
import { openTemplate } from '../components/open';
import { confirmSheet, toast } from '../components/sheet';

export function SettingsScreen({ back }: { back: () => void }) {
  const s = useStore((x) => x.settings);
  const templates = useStore((x) => x.templates);
  const fileRef = useRef<HTMLInputElement>(null);

  const setColor = (k: CalKey, c: string) => updateSettings({ colors: { ...s.colors, [k]: c } });

  return (
    <div>
      <header className="flex items-center gap-1 pt-2 pb-1">
        <button className="w-9 h-9 -ml-2 grid place-items-center text-muted" onClick={back} aria-label="뒤로"><Icon.chevL /></button>
        <h1 className="text-[22px] font-bold tracking-tight">설정</h1>
      </header>

      <Section title="화면" className="!mt-3">
        <Segmented value={s.theme} onChange={(v) => updateSettings({ theme: v })} options={[{ value: 'system', label: '시스템' }, { value: 'light', label: '라이트' }, { value: 'dark', label: '다크' }]} />
      </Section>

      <Section title="근무 템플릿" action={<button className="text-[13px] text-sage-deep" onClick={() => openTemplate()}>+ 추가</button>}>
        <Panel>
          <Divided>
            {templates.map((t) => (
              <Row
                key={t.id}
                left={<>{t.name}{s.defaultTemplateId === t.id && <span className="ml-1.5 text-[11px] px-1.5 py-0.5 rounded bg-sage-soft">기본</span>}</>}
                sub={`${t.start}~${t.end} · 일급 ${won(t.baseDaily)} · 연장 ${won(t.overtimePay)} · 주휴 ${won(t.weeklyHolidayPay)} · 펀치인 ${won(t.punchInBonus)}${t.insDays ? ` · ${t.insDays}번째 근무일 보험료 ${won(t.insLump)}${t.insRate ? `, 이후 ${t.insRate}%` : ''}${t.insPerDay ? ` + ${won(t.insPerDay)}` : ''}` : ''}`}
                onClick={() => openTemplate(t)}
              />
            ))}
          </Divided>
          {templates.length > 1 && (
            <div className="px-4 py-3 border-t border-line/70">
              <label className="text-xs text-muted">기본 템플릿</label>
              <select className="input mt-1" value={s.defaultTemplateId} onChange={(e) => updateSettings({ defaultTemplateId: e.target.value })}>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}
        </Panel>
      </Section>

      <Section title="목표">
        <Panel className="p-4 grid grid-cols-2 gap-3">
          <label className="block"><span className="block text-[13px] text-muted mb-1.5">월간 근무 목표</span><NumInput value={s.monthlyWorkGoal} onChange={(v) => updateSettings({ monthlyWorkGoal: v ?? 0 })} suffix="일" /></label>
          <label className="block"><span className="block text-[13px] text-muted mb-1.5">월 저축 목표</span><MoneyInput value={s.savingsMonthlyGoal} onChange={(v) => updateSettings({ savingsMonthlyGoal: v })} /></label>
          <label className="block"><span className="block text-[13px] text-muted mb-1.5">기본 생리주기</span><NumInput value={s.cycleLength} onChange={(v) => updateSettings({ cycleLength: v ?? 28 })} suffix="일" /></label>
        </Panel>
      </Section>

      <Section title="카테고리 색상" action={<button className="text-[13px] text-muted" onClick={() => updateSettings({ colors: { ...DEFAULT_COLORS } })}>기본값</button>}>
        <Panel>
          <div className="grid grid-cols-2">
            {CAL_ORDER.map((k) => (
              <label key={k} className="flex items-center gap-3 px-4 py-2.5 border-b border-line/60 odd:border-r">
                <span className="relative w-7 h-7 rounded-full shrink-0 overflow-hidden" style={{ background: s.colors[k] }}>
                  <input type="color" value={s.colors[k]} onChange={(e) => setColor(k, e.target.value)} className="absolute inset-0 opacity-0 w-full h-full cursor-pointer" aria-label={`${CAL_LABELS[k]} 색상`} />
                </span>
                <span className="text-sm">{CAL_LABELS[k]}</span>
              </label>
            ))}
          </div>
        </Panel>
      </Section>

      <Section title="데이터">
        <Panel>
          <Divided>
            <Row left="JSON 백업 내보내기" sub="모든 기록과 설정을 파일로 저장" onClick={exportJSON} right={<span className="text-faint">›</span>} />
            <Row left="백업에서 복원" sub="현재 데이터를 백업 파일로 교체" onClick={() => fileRef.current?.click()} right={<span className="text-faint">›</span>} />
            <Row left="CSV 내보내기 · 수입·지출" onClick={() => exportCSV('transactions')} right={<span className="text-faint">›</span>} />
            <Row left="CSV 내보내기 · 근무" onClick={() => exportCSV('shifts')} right={<span className="text-faint">›</span>} />
            <Row left="CSV 내보내기 · 컨디션" onClick={() => exportCSV('conditions')} right={<span className="text-faint">›</span>} />
            <Row left="CSV 내보내기 · 일정" onClick={() => exportCSV('events')} right={<span className="text-faint">›</span>} />
            <Row
              left="예시 데이터 불러오기"
              sub="현재 데이터를 예시 데이터로 교체"
              onClick={async () => {
                if (await confirmSheet('현재 데이터가 모두 예시 데이터로 교체됩니다.\n필요하면 먼저 백업하세요. 계속할까요?', { ok: '불러오기' })) {
                  await restore(buildSample());
                  toast('예시 데이터를 불러왔어요');
                }
              }}
              right={<span className="text-faint">›</span>}
            />
            <Row
              left={<span className="text-minus">모든 데이터 삭제</span>}
              onClick={async () => {
                if (await confirmSheet('모든 기록·목표·설정을 삭제하고 처음 상태로 돌아갑니다.\n되돌릴 수 없어요. 삭제할까요?', { ok: '모두 삭제', danger: true })) {
                  await resetAll();
                  toast('모든 데이터를 삭제했어요');
                }
              }}
            />
          </Divided>
        </Panel>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              const snap = await readBackup(f);
              if (await confirmSheet(`${snap.exportedAt ? new Date(snap.exportedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }) : ''} 백업으로 복원할까요?\n현재 데이터는 교체됩니다.`, { ok: '복원' })) {
                await restore(snap);
                toast('복원했어요');
              }
            } catch (err) {
              toast(err instanceof Error ? err.message : '복원에 실패했어요');
            }
          }}
        />
      </Section>

      <Section title="개인정보">
        <p className="text-[13px] text-muted leading-relaxed px-1">
          모든 데이터는 이 기기의 브라우저 저장소(IndexedDB)에만 저장되며 외부 서버로 전송되지 않습니다. 브라우저 데이터를 지우면 기록도 사라지니 정기적으로 JSON 백업을 해두세요. 아이폰에서는 Safari 공유 버튼 → ‘홈 화면에 추가’로 앱처럼 사용할 수 있어요.
        </p>
        <p className="text-[11px] text-faint px-1 mt-2">공휴일은 2025~2027년 기준 참고용입니다. · 시간대 Asia/Seoul</p>
      </Section>
      <div className="h-6" />
    </div>
  );
}
