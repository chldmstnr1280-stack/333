import type { SensationId } from './sensations';

export interface LibCard {
  id: string;
  category: 'body' | 'friends' | 'care' | 'safety';
  title: string;
  subtitle: string;
  sensation?: SensationId;
  character?: 'yunseul' | 'nubi' | 'oni';
  body: string[];
  tip?: string;
}

export const LIB_CATEGORIES = [
  { id: 'all', label: '모두' },
  { id: 'body', label: '몸의 감각' },
  { id: 'friends', label: '마음 친구들' },
  { id: 'care', label: '돌봄 원리' },
  { id: 'safety', label: '안전 안내' },
] as const;

export const LIBRARY: LibCard[] = [
  {
    id: 'interoception', category: 'body', title: '안테나, 내수용 감각', subtitle: '몸 안의 신호를 알아차리는 힘',
    body: [
      '심장이 뛰는 느낌, 배고픔, 근육의 긴장처럼 몸 안에서 오는 신호를 느끼는 감각을 ‘내수용 감각’이라고 불러요.',
      '이 감각은 사람마다 예민한 정도가 달라요. 섬세하게 느끼는 것은 결함이 아니라, 나를 이해하는 단서가 될 수 있어요.',
      '몸에 색을 칠하는 것은 신호를 측정하는 것이 아니라, 내가 느낀 것을 스스로 표현하고 기억해 두는 방법이에요.',
    ],
    tip: '정답은 없어요. 느껴지는 대로, 느껴지는 만큼만 칠해요.',
  },
  {
    id: 'tension', category: 'body', sensation: 'tension', title: '긴장과 뭉침', subtitle: '몸이 단단하게 지키고 있을 때',
    body: [
      '집중하거나 긴장할 때 어깨, 목, 턱 같은 곳에 힘이 들어가곤 해요. 오래 이어지면 뻣뻣하거나 뭉친 느낌으로 다가올 수 있어요.',
      '긴장을 없애려 애쓰기보다 “여기에 힘이 들어가 있구나” 하고 알아차리는 것만으로도 충분한 시작이에요.',
    ],
    tip: '어깨를 천천히 올렸다 내려놓으며 차이를 느껴봐요.',
  },
  {
    id: 'pressure', category: 'body', sensation: 'pressure', title: '압박과 답답함', subtitle: '눌리고 꽉 찬 느낌',
    body: [
      '가슴이나 배가 눌리는 듯 답답한 느낌은 마음이 바쁘거나 자극이 많을 때 함께 찾아오기도 해요.',
      '다만 갑작스럽고 심한 가슴 통증이나 숨쉬기 힘든 느낌은 자기돌봄보다 의료 도움이 먼저예요.',
    ],
  },
  {
    id: 'heavy', category: 'body', sensation: 'heavy', title: '무거움과 피로', subtitle: '몸이 쉬고 싶다는 목소리',
    body: [
      '팔다리가 묵직하거나 몸 전체가 가라앉는 느낌은 휴식이 필요하다는 신호일 수 있어요.',
      '짧게라도 몸이 원하는 자세로 쉬어가는 것, 그것도 훌륭한 돌봄이에요.',
    ],
  },
  {
    id: 'temp', category: 'body', sensation: 'cold', title: '열감과 차가움', subtitle: '온도로 느끼는 몸의 날씨',
    body: [
      '긴장하면 손발이 차가워지거나, 감정이 올라올 때 얼굴이 화끈해지는 경험은 흔해요.',
      '온도 감각은 주변 환경에도 영향을 받아요. 옷이나 실내 온도를 조절하는 것도 감각을 돌보는 방법이에요.',
    ],
  },
  {
    id: 'comfort', category: 'body', sensation: 'calm', title: '편안함도 기록해요', subtitle: '좋은 감각에 머무르기',
    body: [
      '불편한 감각만 기록할 필요는 없어요. 따뜻함, 편안함, 가벼움을 찾아 칠해보는 것도 안테나를 기르는 연습이에요.',
      '편안한 순간을 음미하면, 나에게 무엇이 도움이 되는지 더 잘 알게 돼요.',
    ],
  },
  {
    id: 'yunseul', category: 'friends', character: 'yunseul', title: '윤슬과 세로토닌', subtitle: '마음이 안정되는 신호',
    body: [
      '윤슬은 물 위에 반짝이는 잔잔한 빛처럼, 차분하고 안정된 상태를 이야기하는 친구예요.',
      '세로토닌은 기분, 수면, 식욕 조절 등에 관여하는 것으로 알려진 신경전달물질이에요. 햇빛을 쬐거나, 규칙적인 생활 리듬과 가벼운 움직임이 도움이 될 수 있다고 알려져 있어요.',
      '이 앱은 기록한 감각으로 세로토닌 수치를 추정하지 않아요. 윤슬은 이해를 돕기 위한 이야기 속 친구예요.',
    ],
  },
  {
    id: 'nubi', category: 'friends', character: 'nubi', title: '누비와 엔도르핀', subtitle: '몸을 부드럽게 감싸는 힘',
    body: [
      '누비는 포근한 누비이불처럼 몸을 부드럽게 감싸주는 친구예요.',
      '엔도르핀은 우리 몸이 스스로 만드는 물질로, 통증을 누그러뜨리고 기분 좋은 느낌과 관련 있다고 알려져 있어요. 운동, 웃음 같은 활동과 함께 이야기되곤 해요.',
      '이 앱은 기록한 감각으로 엔도르핀 상태를 판단하지 않아요.',
    ],
  },
  {
    id: 'oni', category: 'friends', character: 'oni', title: '온이와 옥시토신', subtitle: '유대감이 주는 온기',
    body: [
      '온이는 따뜻한 온기를 나누는 친구예요.',
      '옥시토신은 신뢰와 유대감, 따뜻한 접촉과 관련 있다고 알려진 호르몬이에요. 안전하다고 느끼는 관계, 다정한 말과 손길이 함께 이야기되곤 해요.',
      '이 앱은 기록한 감각으로 옥시토신 수치를 추정하지 않아요. 온이는 이해를 돕기 위한 비유예요.',
    ],
  },
  {
    id: 'breathing', category: 'care', title: '숨을 바꾸지 않아도 괜찮아요', subtitle: '호흡 관찰의 원리',
    body: [
      '호흡 관찰은 숨을 깊게 쉬거나 참는 연습이 아니에요. 지금의 숨을 있는 그대로 바라보는 연습이에요.',
      '숨에 주의를 두는 것이 오히려 불편하다면, 발바닥이나 손의 감각처럼 다른 곳에 주의를 두어도 좋아요.',
    ],
  },
  {
    id: 'beforeafter', category: 'care', title: '전후 비교를 보는 법', subtitle: '변화는 주관적인 기록이에요',
    body: [
      '돌봄 전후에 다시 그린 지도와 점수는 내가 스스로 느낀 짧은 변화를 담은 기록이에요. 의학적인 효과를 뜻하지 않아요.',
      '변화가 없거나 더 불편해졌다고 해서 실패가 아니에요. 그 자체로 나에게 맞는 돌봄을 찾아가는 소중한 정보예요.',
    ],
  },
  {
    id: 'safety', category: 'safety', title: '이럴 땐 의료 도움이 먼저예요', subtitle: '안전 안내',
    body: [
      '갑작스러운 가슴 통증, 심한 호흡곤란, 의식이 흐려지는 느낌, 갑자기 한쪽 몸에 힘이 빠지거나 말이 어눌해질 때는 앱 대신 119 또는 가까운 의료기관에 바로 도움을 요청하세요.',
      '자기돌봄 활동 중 불편감이 커지면 즉시 멈추세요.',
      '이 앱은 웰니스 기록 도구이며 진단이나 치료를 대신하지 않아요. 감각이 오래 이어지거나 걱정된다면 전문가와 상담해 보세요.',
    ],
  },
];
