import { regionOf, regionName, BODY_H, BODY_W, type RegionId, type Side } from './body';
import { SENSATION_MAP, type SensationId } from './sensations';
import type { BodyMapRecord, Stroke } from './types';

export interface Activity {
  id: string;
  title: string;
  /** 제안 화면 제목 */
  invite: string;
  summary: string;
  /** 진행 중 순서대로 보여줄 안내 */
  steps: string[];
  defaultSec: number;
  tone: 'lavender' | 'sage' | 'amber' | 'blue' | 'rose';
}

export const ACTIVITIES: Activity[] = [
  {
    id: 'breath', title: '호흡 관찰', invite: '숨이 오가는 것을 바라볼까요?', tone: 'lavender', defaultSec: 60,
    summary: '숨을 바꾸려 하지 않고, 들어오고 나가는 흐름을 그저 지켜봐요.',
    steps: ['편한 자세로 앉거나 누워요.', '숨을 일부러 바꾸지 않아도 괜찮아요.', '코끝이나 배에서 숨이 오가는 곳을 찾아봐요.', '생각이 떠오르면 알아차리고, 다시 숨으로 돌아와요.', '원의 리듬은 참고만 하고, 내 숨의 속도를 따라가요.'],
  },
  {
    id: 'shoulder', title: '어깨 이완', invite: '어깨의 긴장을 풀어볼까요?', tone: 'lavender', defaultSec: 60,
    summary: '어깨를 천천히 올렸다 내리며 힘이 빠지는 감각을 느껴요.',
    steps: ['어깨에 머무는 감각을 잠시 느껴봐요.', '편안한 만큼만 어깨를 귀 쪽으로 살짝 올려요.', '천천히 내려놓으며 힘이 빠지는 느낌을 살펴요.', '어깨를 앞뒤로 작게 굴려봐요.', '불편하면 움직임을 줄이거나 멈춰도 괜찮아요.'],
  },
  {
    id: 'jaw', title: '턱 힘 알아차리기', invite: '턱에 들어간 힘을 알아차려 볼까요?', tone: 'rose', defaultSec: 60,
    summary: '어금니와 혀, 턱 주변에 들어간 힘을 살피고 가볍게 내려놓아요.',
    steps: ['위아래 어금니가 닿아 있는지 살펴봐요.', '입술은 닫은 채, 어금니 사이에 작은 틈을 둬요.', '혀를 입천장에 편하게 기대어 봐요.', '광대와 관자놀이 주변의 감각도 살펴요.', '힘이 다시 들어가도 괜찮아요. 알아차리면 충분해요.'],
  },
  {
    id: 'touch', title: '접촉감·온도 느끼기', invite: '손과 발의 감각을 느껴볼까요?', tone: 'amber', defaultSec: 60,
    summary: '손바닥, 발바닥이 닿는 곳의 촉감과 온도를 천천히 느껴요.',
    steps: ['발바닥이 바닥에 닿은 느낌을 찾아봐요.', '손바닥을 허벅지나 따뜻한 컵 위에 올려봐요.', '닿는 곳의 온도와 결을 느껴요.', '손가락을 천천히 쥐었다 펴 봐요.', '차갑거나 저린 느낌도 판단 없이 바라봐요.'],
  },
  {
    id: 'quiet', title: '조용한 휴식', invite: '감각을 잠시 쉬게 해줄까요?', tone: 'blue', defaultSec: 180,
    summary: '빛과 소리 자극을 줄이고 조용히 쉬어가요.',
    steps: ['가능하면 화면 밝기와 주변 소리를 줄여요.', '눈을 감거나 시선을 아래로 부드럽게 둬요.', '들리는 소리를 이름 붙이지 않고 흘려보내요.', '몸이 의자나 바닥에 기대는 무게를 느껴요.', '지금은 아무것도 하지 않아도 괜찮아요.'],
  },
  {
    id: 'rest', title: '짧은 휴식', invite: '잠시 쉬어갈까요?', tone: 'sage', defaultSec: 180,
    summary: '애쓰지 않고, 몸이 원하는 자세로 짧게 쉬어요.',
    steps: ['몸이 원하는 자세를 찾아봐요.', '무거운 곳이 있다면 그곳을 바닥에 맡겨요.', '해야 할 일은 잠시 옆에 두어요.', '쉬는 것도 나를 돌보는 일이에요.'],
  },
  {
    id: 'savor', title: '편안함 음미하기', invite: '지금의 편안함을 음미해 볼까요?', tone: 'sage', defaultSec: 60,
    summary: '편안하고 따뜻한 감각이 있는 곳에 잠시 머물러요.',
    steps: ['편안한 감각이 있는 곳을 찾아봐요.', '그 감각의 온도와 크기를 살펴요.', '그 느낌이 머무는 동안 천천히 함께 있어요.', '이 순간을 기억해 두어도 좋아요.'],
  },
  {
    id: 'relax', title: '신체 이완', invite: '몸의 힘을 조금씩 내려놓을까요?', tone: 'sage', defaultSec: 180,
    summary: '얼굴부터 발끝까지 차례로 힘을 살피고 내려놓아요.',
    steps: ['이마와 눈가의 힘을 살펴요.', '턱과 목의 힘을 내려놓아요.', '어깨와 팔이 아래로 무거워지게 둬요.', '배와 허리가 편하게 부풀고 꺼지게 둬요.', '다리와 발끝까지 힘을 풀어요.'],
  },
  {
    id: 'scan', title: '바디스캔', invite: '머리부터 발끝까지 살펴볼까요?', tone: 'lavender', defaultSec: 300,
    summary: '몸의 각 부위에 차례로 주의를 옮기며 감각을 관찰해요.',
    steps: ['정수리와 이마의 감각을 느껴요.', '얼굴, 턱, 목으로 주의를 옮겨요.', '어깨와 팔, 손끝까지 내려가요.', '가슴과 등, 배와 허리를 살펴요.', '골반과 다리, 발바닥까지 내려가요.', '몸 전체를 한 번에 느껴봐요.'],
  },
  {
    id: 'ground', title: '그라운딩', invite: '지금 여기로 돌아와 볼까요?', tone: 'amber', defaultSec: 60,
    summary: '보이는 것, 들리는 것, 닿는 것으로 주의를 현재에 둬요.',
    steps: ['눈에 보이는 것 다섯 가지를 찾아봐요.', '몸에 닿는 것 네 가지를 느껴봐요.', '들리는 소리 세 가지에 귀 기울여요.', '냄새 두 가지를 찾아봐요.', '지금 느껴지는 맛이나 숨 하나를 느껴요.'],
  },
  {
    id: 'walk', title: '짧은 산책', invite: '잠깐 걸어볼까요?', tone: 'sage', defaultSec: 300,
    summary: '천천히 걸으며 발바닥이 닿는 감각을 느껴요.',
    steps: ['안전한 곳에서 천천히 걸어요.', '발바닥이 닿고 떨어지는 느낌을 살펴요.', '팔이 흔들리는 리듬을 느껴요.', '주변의 공기와 빛을 느껴봐요.'],
  },
  {
    id: 'env', title: '감각 환경 조절', invite: '주변 환경을 편하게 바꿔볼까요?', tone: 'blue', defaultSec: 60,
    summary: '조명, 소리, 온도, 옷처럼 지금 바꿀 수 있는 것을 조절해요.',
    steps: ['너무 밝거나 시끄러운 것이 있는지 살펴요.', '바꿀 수 있는 것 하나를 골라요.', '조명이나 소리, 온도를 조절해 봐요.', '조절한 뒤 몸의 느낌을 다시 살펴요.'],
  },
  {
    id: 'compassion', title: '자기자비', invite: '나에게 다정한 말을 건네볼까요?', tone: 'rose', defaultSec: 180,
    summary: '힘든 감각을 느끼는 나에게 친구에게 하듯 말을 건네요.',
    steps: ['한 손을 가슴이나 편한 곳에 올려도 좋아요.', '“지금 힘들구나” 하고 알아줘요.', '“이런 느낌은 누구에게나 찾아와” 하고 떠올려요.', '“나에게 다정해도 괜찮아” 하고 말해줘요.'],
  },
];

export const ACTIVITY_MAP = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a])) as Record<string, Activity>;
export const DURATIONS = [30, 60, 180, 300];
export function durationLabel(sec: number) {
  return sec < 60 ? `${sec}초` : `${Math.round(sec / 60)}분`;
}

export function strokeRegion(s: Stroke): RegionId {
  const counts = new Map<RegionId, number>();
  for (let i = 0; i < s.points.length; i += 2) {
    const r = regionOf(s.points[i] * BODY_W, s.points[i + 1] * BODY_H, s.side);
    counts.set(r, (counts.get(r) ?? 0) + 1);
  }
  let best: RegionId = 'chest';
  let n = -1;
  for (const [r, c] of counts) if (c > n) { best = r; n = c; }
  return best;
}

/** 기록에서 (감각, 부위) 쌍을 중복 없이 뽑는다 */
export function sensationRegions(rec: BodyMapRecord) {
  const map = new Map<string, { sensation: SensationId; side: Side; region: RegionId; label: string }>();
  for (const s of rec.strokes) {
    if (s.tool !== 'brush' || !s.sensation) continue;
    const region = strokeRegion(s);
    const label = regionName(s.side, region);
    const key = `${s.sensation}|${label}`;
    if (!map.has(key)) map.set(key, { sensation: s.sensation, side: s.side, region, label });
  }
  return [...map.values()];
}

export interface Suggestion { activity: Activity; reason: string }

/** 감각 기록에 따른 자기돌봄 제안 (진단이 아닌 웰니스 제안) */
export function suggest(rec: BodyMapRecord | null): Suggestion {
  if (!rec) return { activity: ACTIVITY_MAP.breath, reason: '지금 이 순간의 몸에 주의를 기울여 봐요.' };
  const pairs = sensationRegions(rec);
  const intens = rec.intensities;
  const discomfort = pairs.filter((p) => !SENSATION_MAP[p.sensation].comfort);
  const kinds = new Set(discomfort.map((p) => p.sensation));
  const has = (s: SensationId, regions?: RegionId[]) =>
    discomfort.some((p) => p.sensation === s && (!regions || regions.includes(p.region)));

  if (pairs.length && !discomfort.length) {
    return { activity: ACTIVITY_MAP.savor, reason: '편안한 감각을 기록했어요. 이 느낌에 잠시 머물러 봐요.' };
  }
  if (rec.contexts.includes('소음') || kinds.size >= 4) {
    return { activity: ACTIVITY_MAP.quiet, reason: '여러 감각이 한꺼번에 느껴질 때는 자극을 줄이고 쉬어가는 것도 좋아요.' };
  }
  if (has('tension', ['jaw'])) {
    return { activity: ACTIVITY_MAP.jaw, reason: '턱 주변에 긴장을 기록했어요.' };
  }
  if (has('tension', ['shoulder', 'neck']) || has('pressure', ['shoulder', 'neck'])) {
    return { activity: ACTIVITY_MAP.shoulder, reason: '어깨와 목 주변에 긴장을 기록했어요.' };
  }
  if (has('cold', ['hand', 'foot']) || has('tingle', ['hand', 'foot'])) {
    return { activity: ACTIVITY_MAP.touch, reason: '손이나 발에서 감각을 기록했어요.' };
  }
  if (has('heavy')) {
    return { activity: ACTIVITY_MAP.rest, reason: '무거움과 피로를 기록했어요. 짧게 쉬어가요.' };
  }
  if (has('tension') && (intens.tension ?? 5) <= 4) {
    return { activity: ACTIVITY_MAP.breath, reason: '가벼운 긴장을 기록했어요.' };
  }
  if (rec.emotions.some((e) => ['불안', '두려움', '복잡함'].includes(e))) {
    return { activity: ACTIVITY_MAP.ground, reason: '마음이 복잡할 때는 지금 여기로 주의를 옮겨봐요.' };
  }
  if (rec.emotions.some((e) => ['슬픔', '외로움'].includes(e))) {
    return { activity: ACTIVITY_MAP.compassion, reason: '힘든 마음을 기록했어요. 나에게 다정한 시간을 줘요.' };
  }
  return { activity: ACTIVITY_MAP.breath, reason: '숨을 바라보며 몸의 신호에 귀 기울여 봐요.' };
}
