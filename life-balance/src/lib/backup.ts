import type { DataSnapshot } from '../data/types';
import { getState, snapshot } from '../data/store';
import { catLabel, CAL_LABELS, SHIFT_STATUS_LABEL } from '../data/defaults';
import { shiftPay } from './calc';
import { today } from './date';
import { toast } from '../components/sheet';

type DownloadsApi = { save: (r: { filename: string; data: string | Blob }) => Promise<{ status: string }> };
type ClaudeRuntime = { use?: (name: string) => Promise<unknown> };

let dlApi: Promise<DownloadsApi | null> | null = null;
/** claude.ai 아티팩트 안에서는 downloads 기능으로, 일반 브라우저에서는 링크 다운로드로 저장 */
const getDownloads = () => {
  if (!dlApi) {
    const c = (window as unknown as { claude?: ClaudeRuntime }).claude;
    dlApi = c?.use ? (c.use('downloads') as Promise<DownloadsApi | null>).catch(() => null) : Promise.resolve(null);
  }
  return dlApi;
};
if (typeof window !== 'undefined') setTimeout(() => void getDownloads(), 0);

function anchorDownload(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function download(name: string, content: string, mime: string) {
  const inClaude = !!(window as unknown as { claude?: ClaudeRuntime }).claude?.use;
  if (!inClaude) return anchorDownload(name, content, mime);
  const api = await getDownloads();
  if (!api) return toast('이 화면에서는 파일 저장을 쓸 수 없어요. 브라우저에서 열어 주세요.');
  try {
    await api.save({ filename: name, data: content });
    toast('파일을 저장했어요');
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === 'declined') toast('저장을 취소했어요');
    else if (code === 'rate_limited') toast('잠시 후 다시 시도해 주세요');
    else if (code === 'host_unavailable') toast('이 앱에서는 저장할 수 없어요. 브라우저나 컴퓨터에서 열어 주세요.');
    else toast('파일을 저장하지 못했어요');
  }
}

export function exportJSON() {
  download(`life-balance-backup-${today()}.json`, JSON.stringify(snapshot(), null, 2), 'application/json');
}

export async function readBackup(file: File): Promise<DataSnapshot> {
  const text = await file.text();
  const data = JSON.parse(text) as DataSnapshot;
  if (!data || typeof data !== 'object' || !Array.isArray(data.transactions) || !data.settings) throw new Error('LIFE BALANCE 백업 파일이 아닙니다.');
  return data;
}

const esc = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCSV = (rows: unknown[][]) => '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');

export function exportCSV(kind: 'transactions' | 'shifts' | 'conditions' | 'events', month?: string) {
  const st = getState();
  const inMonth = (d: string) => !month || d.startsWith(month);
  const goal = (id?: string) => st.goals.find((g) => g.id === id)?.name ?? '';
  let rows: unknown[][] = [];
  if (kind === 'transactions') {
    rows = [['날짜', '구분', '상태', '카테고리', '내용', '금액', '개인/사업', '저축목표', '메모']];
    st.transactions.filter((t) => inMonth(t.date)).sort((a, b) => a.date.localeCompare(b.date)).forEach((t) =>
      rows.push([t.date, t.type === 'income' ? '수입' : t.type === 'expense' ? '지출' : t.direction === 'out' ? '저축 인출' : '저축 이체', t.status === 'actual' ? '실제' : '예정', catLabel(t.category), t.title ?? '', t.amount, t.scope === 'business' ? '사업' : '개인', goal(t.goalId), t.memo ?? '']),
    );
  } else if (kind === 'shifts') {
    rows = [['날짜', '템플릿', '상태', '연장근무', '공휴일', '예상 수령액', '근무시간(분)', '메모']];
    const tpl = new Map(st.templates.map((t) => [t.id, t]));
    st.shifts.filter((s) => inMonth(s.date)).sort((a, b) => a.date.localeCompare(b.date)).forEach((s) => {
      const p = shiftPay(s, tpl.get(s.templateId), st.shifts);
      rows.push([s.date, tpl.get(s.templateId)?.name ?? '', SHIFT_STATUS_LABEL[s.status], s.overtime ? 'Y' : 'N', s.holiday ? 'Y' : 'N', p.net, p.minutes, s.memo ?? '']);
    });
  } else if (kind === 'conditions') {
    rows = [['날짜', '컨디션', '에너지', '기분', '스트레스', '수면시간', '수면만족도', '체중', '식사', '단백질', '운동', '통증', '생리', 'PMS', '메모']];
    st.conditions.filter((c) => inMonth(c.date)).sort((a, b) => a.date.localeCompare(b.date)).forEach((c) =>
      rows.push([c.date, c.overall, c.energy, c.mood, c.stress, c.sleepHours, c.sleepQuality, c.weight, c.meals, c.protein ? 'Y' : '', c.exercise ? 'Y' : '', c.pain?.join('/'), c.period ? 'Y' : '', c.pms?.join('/'), c.memo]),
    );
  } else {
    rows = [['날짜', '카테고리', '제목', '시작', '종료', '하루종일', '주요', '메모']];
    st.events.filter((e) => inMonth(e.date)).sort((a, b) => a.date.localeCompare(b.date)).forEach((e) =>
      rows.push([e.date, CAL_LABELS[e.category], e.title, e.start ?? '', e.end ?? '', e.allDay ? 'Y' : '', e.important ? 'Y' : '', e.memo ?? '']),
    );
  }
  const names = { transactions: '수입지출', shifts: '근무', conditions: '컨디션', events: '일정' };
  download(`life-balance-${names[kind]}${month ? `-${month}` : ''}-${today()}.csv`, toCSV(rows), 'text/csv;charset=utf-8');
}
