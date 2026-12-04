import type { Cat } from '../lib/values';
import { CAT } from '../lib/values';

/** 영역별 식물 SVG. stage 0~5, extra = 열매 추가 개수 */
export function Plant({ cat, stage, extra = 0, grow }: { cat: Cat; stage: number; extra?: number; grow?: boolean }) {
  const c = CAT[cat];
  const G = 104; // 땅 높이
  const h = [0, 14, 30, 46, 60, 70][stage] + extra * 2;
  const top = G - h;
  const leafColor = cat === 'wealth' ? '#7E9B4E' : cat === 'body' ? '#6E9C5E' : cat === 'mind' ? '#7F9A72' : '#6F9467';
  const leaves: JSX.Element[] = [];
  const nLeaves = Math.max(0, Math.min(stage + 1, 5)) + Math.floor(extra / 2);
  const fruits: JSX.Element[] = [];

  if (stage === 0) {
    return (
      <svg viewBox="0 0 100 120" className="w-full h-full">
        <ellipse cx="50" cy={G + 2} rx="22" ry="5" fill="rgb(var(--soil))" />
        <ellipse cx="50" cy={G - 2} rx="5" ry="3.5" fill={c.color} opacity="0.75" />
      </svg>
    );
  }

  // 줄기
  let stem: JSX.Element;
  if (cat === 'future' && stage >= 2) {
    stem = <path d={`M50 ${G} L50 ${top + 10}`} stroke="#7A5C3E" strokeWidth={2 + stage * 0.8} strokeLinecap="round" />;
  } else if (cat === 'body') {
    const stalks = stage >= 3 ? [42, 50, 58] : stage >= 2 ? [46, 54] : [50];
    stem = (
      <g>
        {stalks.map((x, i) => {
          const hh = h - i * 6 + (i === 1 ? 6 : 0);
          return (
            <g key={x}>
              <line x1={x} y1={G} x2={x} y2={G - hh} stroke="#6E9C5E" strokeWidth="3" strokeLinecap="round" />
              {Array.from({ length: Math.floor(hh / 12) }, (_, k) => <line key={k} x1={x - 2} x2={x + 2} y1={G - (k + 1) * 12} y2={G - (k + 1) * 12} stroke="#4F7A45" strokeWidth="1.2" />)}
            </g>
          );
        })}
      </g>
    );
  } else if (cat === 'bond' && stage >= 2) {
    stem = <g><path d={`M50 ${G} Q44 ${G - h / 2} 42 ${top}`} stroke="#6F9467" strokeWidth="2.4" fill="none" strokeLinecap="round" /><path d={`M50 ${G} Q56 ${G - h / 2} 59 ${top + 8}`} stroke="#6F9467" strokeWidth="2.4" fill="none" strokeLinecap="round" /></g>;
  } else {
    stem = <path d={`M50 ${G} Q${cat === 'heart' ? 47 : 52} ${G - h / 2} 50 ${top}`} stroke="#6F9467" strokeWidth={cat === 'heart' ? 1.6 : 2.4} fill="none" strokeLinecap="round" />;
  }

  // 잎
  if (cat !== 'future' || stage < 2) {
    for (let i = 0; i < nLeaves; i++) {
      const y = G - 8 - (i * (h - 10)) / Math.max(1, nLeaves);
      const side = i % 2 ? 1 : -1;
      const x = 50 + (cat === 'body' ? side * 8 : 0);
      if (cat === 'wealth') leaves.push(<g key={i}><circle cx={x + side * 9} cy={y - 2} r="5.5" fill={leafColor} /><circle cx={x + side * 9} cy={y - 2} r="2.2" fill="#A9C27A" /></g>);
      else if (cat === 'mind' || cat === 'body') leaves.push(<ellipse key={i} cx={x + side * 9} cy={y - 3} rx="10" ry="2.6" transform={`rotate(${side * -25} ${x + side * 9} ${y - 3})`} fill={leafColor} />);
      else if (cat === 'heart') leaves.push(<path key={i} d={`M50 ${y} q${side * 8} -6 ${side * 13} -3`} stroke={leafColor} strokeWidth="1.4" fill="none" />);
      else leaves.push(<ellipse key={i} cx={50 + side * 10} cy={y - 3} rx="9" ry="5" transform={`rotate(${side * -20} ${50 + side * 10} ${y - 3})`} fill={leafColor} />);
    }
  } else {
    // 나무 수관
    const r = 6 + stage * 5 + extra;
    leaves.push(<circle key="c1" cx="50" cy={top + 4} r={r} fill="#6F9467" />, <circle key="c2" cx={50 - r * 0.6} cy={top + 10} r={r * 0.7} fill="#7FA375" />, <circle key="c3" cx={50 + r * 0.6} cy={top + 10} r={r * 0.7} fill="#5F8759" />);
  }

  // 꽃·열매
  const bloomAt = (x: number, y: number, k: string, big = false) => {
    const s = big ? 1.25 : 1;
    if (cat === 'wealth') return <g key={k}><circle cx={x} cy={y} r={4.5 * s} fill={c.bloom} stroke="#9C7A2A" strokeWidth="0.8" /><text x={x} y={y + 1.8} fontSize={5 * s} textAnchor="middle" fill="#7A5A16" fontWeight="700">₩</text></g>;
    if (cat === 'mind') return <g key={k}><ellipse cx={x} cy={y} rx={2.6 * s} ry={3.4 * s} fill={c.color} /></g>;
    if (cat === 'body') return <g key={k}><ellipse cx={x} cy={y} rx={5 * s} ry={2 * s} fill="#9BC48C" /></g>;
    if (cat === 'heart') return <g key={k}>{Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={x} cy={y - 4.5 * s} rx={1.8 * s} ry={3.8 * s} fill={c.bloom} transform={`rotate(${i * 45} ${x} ${y})`} />)}<circle cx={x} cy={y} r={2 * s} fill="#E8C35A" /></g>;
    if (cat === 'bond') return <g key={k}>{Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx={x} cy={y - 6 * s} rx={2 * s} ry={4 * s} fill={c.bloom} transform={`rotate(${i * 30} ${x} ${y})`} />)}<circle cx={x} cy={y} r={4 * s} fill="#7A4E23" /></g>;
    return <circle key={k} cx={x} cy={y} r={3 * s} fill={c.bloom} />;
  };
  if (stage === 3) {
    fruits.push(<ellipse key="bud" cx={cat === 'bond' ? 42 : 50} cy={top - 2} rx="3" ry="4.5" fill={c.bloom} opacity="0.85" />);
  }
  if (stage >= 4) {
    if (cat === 'bond') fruits.push(bloomAt(42, top, 'b1', true), bloomAt(59, top + 8, 'b2'));
    else if (cat === 'future') fruits.push(bloomAt(44, top + 6, 'f1'), bloomAt(56, top + 2, 'f2'));
    else fruits.push(bloomAt(50, top - 2, 'b0', true));
  }
  if (stage >= 5) {
    const spots = [[38, top + 22], [62, top + 18], [36, top + 38], [64, top + 34], [42, top + 12], [58, top + 28], [50, top + 44], [40, top + 50]];
    const n = 2 + extra;
    for (let i = 0; i < Math.min(n, spots.length); i++) fruits.push(bloomAt(spots[i][0], spots[i][1], `x${i}`));
  }

  return (
    <svg viewBox="0 0 100 120" className={`w-full h-full ${grow ? 'plant-grow' : ''}`} style={{ transformOrigin: '50% 87%' }}>
      <ellipse cx="50" cy={G + 2} rx="26" ry="5" fill="rgb(var(--soil))" />
      {stem}
      {leaves}
      {fruits}
    </svg>
  );
}
