import { useRef } from 'react';
import { confirmDialog, toast } from '../components/overlay';
import { Card, Header, Icon, SectionTitle } from '../components/ui';
import { seoulDate } from '../lib/date';
import { saveTextFile } from '../lib/file';
import { go } from '../lib/nav';
import { deleteAll, exportJson, importJson, setMeta, useStore } from '../lib/store';

function Row({ icon, title, desc, onClick, danger }: { icon: 'download' | 'upload' | 'trash' | 'tag'; title: string; desc?: string; onClick: () => void; danger?: boolean }) {
  return (
    <button className="flex w-full items-center gap-3 rounded-2xl p-2 text-left active:bg-mist" onClick={onClick}>
      <span className={`grid h-10 w-10 place-items-center rounded-full ${danger ? 'bg-rose/30 text-[#9B5A55]' : 'bg-sage-soft text-forest'}`}><Icon name={icon} size={20} /></span>
      <span className="flex-1">
        <span className={`block text-[14.5px] font-medium ${danger ? 'text-[#9B5A55]' : 'text-ink'}`}>{title}</span>
        {desc && <span className="block text-[12px] text-muted">{desc}</span>}
      </span>
    </button>
  );
}

export default function Me() {
  const records = useStore((s) => s.records);
  const sessions = useStore((s) => s.sessions);
  const persistent = useStore((s) => s.persistent);
  const marks = useStore((s) => s.meta.showMarks);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-ivory paper-bg">
      <Header title="나의 공간" onBack={() => go.pop()} />
      <div className="mx-auto max-w-md space-y-3 px-5 pb-10">
        <Card>
          <SectionTitle>개인정보와 저장</SectionTitle>
          <p className="text-[13.5px] leading-relaxed text-ink">
            모든 기록은 {persistent ? '이 기기의 브라우저 저장소(IndexedDB)' : '현재 화면의 메모리'}에만 저장되고, 외부 서버로 전송되지 않아요.
            외부 분석 도구나 AI도 사용하지 않아요.
          </p>
          <p className="mt-2 text-[12.5px] text-muted">감각 기록 {records.length}개 · 자기돌봄 {sessions.length}개</p>
        </Card>
        <Card>
          <SectionTitle>보기 설정</SectionTitle>
          <button className="flex w-full items-center gap-3 rounded-2xl p-2 text-left" role="switch" aria-checked={marks} onClick={() => setMeta({ showMarks: !marks })}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-sage-soft text-forest"><Icon name="tag" size={20} /></span>
            <span className="flex-1">
              <span className="block text-[14.5px] font-medium text-ink">감각 글자 표시</span>
              <span className="block text-[12px] text-muted">색을 구분하기 어려울 때, 지도 위에 감각의 첫 글자를 함께 보여줘요.</span>
            </span>
            <span className={`relative h-7 w-12 rounded-full transition ${marks ? 'bg-sage-deep' : 'bg-line'}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${marks ? 'left-6' : 'left-1'}`} />
            </span>
          </button>
        </Card>
        <Card>
          <SectionTitle>데이터 관리</SectionTitle>
          <div className="-mx-2 space-y-1">
            <Row
              icon="download"
              title="백업 파일 저장"
              desc="내 기록을 JSON 파일로 저장해요. 직접 선택할 때만 파일이 만들어져요."
              onClick={async () => {
                const r = await saveTextFile(`antenna-backup-${seoulDate()}.json`, exportJson());
                if (r === 'saved') toast('백업 파일을 저장했어요');
                else if (r === 'failed') toast('이 환경에서는 파일을 저장할 수 없어요');
              }}
            />
            <Row icon="upload" title="백업 불러오기" desc="저장해 둔 백업 파일의 기록을 합쳐요." onClick={() => fileRef.current?.click()} />
            <Row
              icon="trash"
              danger
              title="모든 기록 삭제"
              desc="감각 기록과 자기돌봄 기록을 모두 지워요."
              onClick={async () => {
                const ok = await confirmDialog({ title: '모든 기록을 삭제할까요?', message: `감각 기록 ${records.length}개와 자기돌봄 ${sessions.length}개가 지워져요.\n되돌릴 수 없어요.`, ok: '모두 삭제', danger: true });
                if (!ok) return;
                await deleteAll();
                toast('모든 기록을 삭제했어요');
              }}
            />
          </div>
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
                const r = await importJson(await f.text());
                toast(`기록 ${r.records}개, 자기돌봄 ${r.sessions}개를 불러왔어요`);
              } catch (err) {
                toast(err instanceof Error ? err.message : '불러오지 못했어요');
              }
            }}
          />
        </Card>
        <Card>
          <SectionTitle>안전 안내</SectionTitle>
          <ul className="list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-ink">
            <li>이 앱은 웰니스 기록 도구이며, 진단·치료를 대신하지 않아요.</li>
            <li>색칠한 지도는 객관적인 생체 신호가 아닌, 스스로 느낀 감각의 표현이에요.</li>
            <li>감각을 특정 질환과 연결해 해석하지 않아요.</li>
            <li>갑작스러운 가슴 통증, 심한 호흡곤란, 의식 변화가 있다면 <b>119 또는 의료기관</b>에 먼저 연락하세요.</li>
            <li>자기돌봄 중 불편감이 커지면 즉시 멈추세요.</li>
          </ul>
        </Card>
        <p className="pt-2 text-center text-[11.5px] text-faint">나의 섬세한 안테나 · Bloomier Lab · v0.1</p>
      </div>
    </div>
  );
}
