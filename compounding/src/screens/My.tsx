import { useRef } from 'react';
import { actions, useStore, type State } from '../lib/store';
import { CAT } from '../lib/values';
import { today } from '../lib/date';
import { Card, H } from '../components/ui';
import { confirmSheet, toast } from '../components/sheet';
import { saveFile } from '../lib/file';

export function My({ editProfile }: { editProfile: () => void }) {
  const s = useStore((x) => x);
  const p = s.profile;
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <header className="pt-4"><h1 className="text-[24px] font-bold">마이페이지</h1></header>

      <H action={<button className="text-[14px] text-sage-deep" onClick={editProfile}>우선순위 수정</button>}>나의 가치관</H>
      <Card className="space-y-4 text-[15px]">
        <Row k="중요한 것">{p.priorities.map((c, i) => `${i + 1}. ${CAT[c].name}`).join('  ') || '-'}</Row>
        <Row k="채우고 싶은 것">{p.lacking.map((c) => CAT[c].name).join(', ') || '-'}</Row>
        <Row k="살고 싶은 삶">{[...p.life, p.lifeNote].filter(Boolean).join(', ') || '-'}</Row>
        <Row k="줄이고 싶은 것">{p.reduce.join(', ') || '-'}</Row>
        <Row k="지키고 싶은 행복">{p.keep.join(', ') || '-'}</Row>
      </Card>

      <H>알림</H>
      <Card>
        <label className="flex items-center justify-between gap-3">
          <span><span className="block text-[16px]">하루 한 번 기록 알림</span><span className="block text-[13px] text-muted mt-0.5">기록하지 않아도 괜찮아요. 원할 때만 켜 두세요.</span></span>
          <input type="checkbox" className="w-6 h-6 accent-[rgb(var(--sage-deep))]" checked={p.notify} onChange={(e) => actions.setProfile({ notify: e.target.checked })} />
        </label>
        {p.notify && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-line/70">
            <span className="text-[15px] text-muted">알림 시간</span>
            <input type="time" className="bg-sunken rounded-xl h-10 px-3" value={p.notifyTime} onChange={(e) => actions.setProfile({ notifyTime: e.target.value })} />
          </div>
        )}
        <p className="text-[12px] text-faint mt-3">실제 알림 발송은 토스 미니앱 출시 후 지원돼요.</p>
      </Card>

      <H>프리미엄</H>
      <div className="rounded-3xl p-5 bg-gold-soft">
        <div className="text-[13px] font-semibold text-gold-deep">곧 만나요</div>
        <div className="text-[18px] font-bold mt-1">더 깊이 돌아보는 복리의 마법</div>
        <ul className="text-[14px] mt-3 space-y-1.5">
          <li>· 상세 가치 축적 리포트</li><li>· 나만의 가치 카테고리</li><li>· 선택 이후 만족도 분석</li>
          <li>· 장기 성장 시뮬레이션</li><li>· 월간·연간 인생 결산</li><li>· 정원 테마 꾸미기</li>
        </ul>
        <p className="text-[13px] text-muted mt-3">월 2,900원 · 연 24,900원 (예정)</p>
      </div>

      <H>데이터 관리</H>
      <div className="rounded-3xl bg-surface divide-y divide-line/70">
        <button className="w-full text-left px-5 py-4 text-[15px]" onClick={() => saveFile(`복리의마법-백업-${today()}.json`, JSON.stringify(s, null, 2))}>
          백업 파일 저장<span className="block text-[13px] text-muted mt-0.5">기록 {s.records.length}개 · 선택 {s.choices.length}개</span>
        </button>
        <button className="w-full text-left px-5 py-4 text-[15px]" onClick={() => fileRef.current?.click()}>백업에서 불러오기</button>
        <button className="w-full text-left px-5 py-4 text-[15px] text-[#C0634F]" onClick={async () => {
          if (await confirmSheet('모든 기록과 가치관 설정을 지울까요?\n지운 데이터는 되돌릴 수 없어요.', '모두 지우기', true)) { actions.reset(); toast('모든 데이터를 지웠어요'); }
        }}>모든 데이터 지우기</button>
      </div>
      <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (!f) return;
        try {
          const data = JSON.parse(await f.text()) as State;
          if (!data.profile || !Array.isArray(data.records)) throw new Error();
          if (await confirmSheet(`기록 ${data.records.length}개를 불러올까요?\n지금 데이터는 백업 내용으로 바뀌어요.`, '불러오기')) { actions.replaceAll(data); toast('불러왔어요'); }
        } catch { toast('복리의 마법 백업 파일이 아니에요'); }
      }} />
      <p className="text-[12px] text-faint mt-3 px-1 leading-relaxed">기록은 이 기기에만 저장되고 외부로 보내지 않아요.</p>
      <div className="h-8" />
    </div>
  );
}
function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return <div><div className="text-[13px] text-muted">{k}</div><div className="mt-0.5">{children}</div></div>;
}
