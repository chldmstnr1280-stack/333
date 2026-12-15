// 성별 중립 신체 템플릿 (body units: 200 x 450)
export const BODY_W = 200;
export const BODY_H = 450;
export const TEMPLATE_VERSION = 1;

export type Side = 'front' | 'back';

const SHAPES = [
  // 목
  'M88,58 C88,68 86,76 84,82 L116,82 C114,76 112,68 112,58 Z',
  // 몸통
  'M62,92 C74,84 86,82 100,82 C114,82 126,84 138,92 C146,98 148,110 146,124 C144,146 140,162 138,180 C136,200 140,214 144,232 L56,232 C60,214 64,200 62,180 C60,162 56,146 54,124 C52,110 54,98 62,92 Z',
  // 골반
  'M56,226 L144,226 C148,246 148,262 142,276 C130,284 112,286 100,286 C88,286 70,284 58,276 C52,262 52,246 56,226 Z',
  // 다리
  'M58,262 C56,300 60,336 66,366 C70,388 70,408 70,424 L90,424 C90,404 92,384 94,362 C98,330 100,300 100,276 Z',
  'M142,262 C144,300 140,336 134,366 C130,388 130,408 130,424 L110,424 C110,404 108,384 106,362 C102,330 100,300 100,276 Z',
  // 발
  'M70,420 C66,430 62,438 66,442 C72,446 86,446 92,442 C94,436 92,428 90,420 Z',
  'M130,420 C134,430 138,438 134,442 C128,446 114,446 108,442 C106,436 108,428 110,420 Z',
  // 팔
  'M64,92 C52,94 46,104 45,120 C44,140 42,160 40,180 C38,200 36,222 34,240 L46,242 C50,222 54,200 56,182 C58,166 60,150 62,134 Z',
  'M136,92 C148,94 154,104 155,120 C156,140 158,160 160,180 C162,200 164,222 166,240 L154,242 C150,222 146,200 144,182 C142,166 140,150 138,134 Z',
  // 손
  'M34,238 C30,248 28,262 32,272 C36,278 44,278 46,270 C48,260 48,250 46,240 Z',
  'M166,238 C170,248 172,262 168,272 C164,278 156,278 154,270 C152,260 152,250 154,240 Z',
];

let cached: Path2D[] | null = null;
/** 몸을 이루는 도형들(겹치는 부분의 방향 문제를 피하려고 각각 칠한다) */
export function bodyParts(): Path2D[] {
  if (cached) return cached;
  const head = new Path2D();
  head.ellipse(100, 40, 21, 26, 0, 0, Math.PI * 2);
  cached = [head, ...SHAPES.map((d) => new Path2D(d))];
  return cached;
}
export function fillBody(ctx: CanvasRenderingContext2D) {
  for (const p of bodyParts()) ctx.fill(p);
}
export function strokeBody(ctx: CanvasRenderingContext2D) {
  for (const p of bodyParts()) ctx.stroke(p);
}

/** SVG 아이콘 등에서 쓰는 실루엣 */
export const BODY_SVG_PATHS = SHAPES;

export function guidePaths(side: Side): string[] {
  if (side === 'back') {
    return [
      'M100,86 C99,120 101,160 100,226',
      'M76,104 C70,116 72,132 82,140',
      'M124,104 C130,116 128,132 118,140',
      'M70,246 C84,256 96,256 100,250 C104,256 116,256 130,246',
    ];
  }
  return [
    'M78,96 C86,100 94,100 100,98 C106,100 114,100 122,96',
    'M100,104 L100,150',
    'M96,196 C98,198 102,198 104,196',
  ];
}

export type RegionId =
  | 'head' | 'jaw' | 'neck' | 'shoulder' | 'arm' | 'hand'
  | 'chest' | 'belly' | 'pelvis' | 'leg' | 'foot';

const REGION_NAMES: Record<Side, Record<RegionId, string>> = {
  front: { head: '머리', jaw: '턱', neck: '목', shoulder: '어깨', arm: '팔', hand: '손', chest: '가슴', belly: '배', pelvis: '골반', leg: '다리', foot: '발' },
  back: { head: '뒷머리', jaw: '턱', neck: '목', shoulder: '어깨', arm: '팔', hand: '손', chest: '등', belly: '허리', pelvis: '엉덩이', leg: '다리', foot: '발' },
};

export function regionName(side: Side, r: RegionId) {
  return REGION_NAMES[side][r];
}

/** 신체 좌표(body units) → 부위 */
export function regionOf(x: number, y: number, side: Side): RegionId {
  const dx = Math.abs(x - 100);
  if (y < 66) {
    if (side === 'front' && y >= 50 && dx < 16) return 'jaw';
    if (y < 60 || dx > 18) return 'head';
  }
  if (y < 86 && dx < 20) return 'neck';
  if (y >= 236 && dx > 50) return 'hand';
  if (y < 100) return dx < 12 ? 'neck' : 'shoulder';
  if (y < 110 && dx >= 18) return 'shoulder';
  if (dx > 46 && y >= 100 && y < 250) return 'arm';
  if (y < 160) return 'chest';
  if (y < 232) return 'belly';
  if (y < 290) return 'pelvis';
  if (y < 420) return 'leg';
  return 'foot';
}
