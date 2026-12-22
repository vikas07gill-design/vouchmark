// The "job journey" story drawn as one SVG, driven by a single number p (0 → 1).
//   0.00 – 0.33  A young man in a T-shirt and jeans walks the street looking for a job.
//   0.33 – 0.70  He changes into a 3-piece suit and gives an interview.
//   0.70 – 1.00  He shakes hands, gets the offer letter and celebrates.
// The same file is used by the website (src/components/journeyArt.tsx in the repo root).
// Only the element kit differs: plain <svg> tags on the web, react-native-svg in the app.
// Keep both copies the same when you change one.
import type { ElementType, ReactNode } from "react";

export type SvgKit = {
  Svg: ElementType; G: ElementType; Path: ElementType; Circle: ElementType;
  Rect: ElementType; Ellipse: ElementType; Line: ElementType; Text: ElementType;
};

export const W = 360;
export const H = 300;
const GROUND = 252;

// ---------- small maths helpers ----------
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** 0 before a, 1 after b, eased in between. */
export const seg = (p: number, a: number, b: number) => smooth(clamp((p - a) / (b - a)));
/** Piecewise interpolation through [p, value] keyframes, eased between each pair. */
function keys(p: number, k: [number, number][]) {
  if (p <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (p <= k[i][0]) {
      const [a, va] = k[i - 1];
      const [b, vb] = k[i];
      return va + (vb - va) * smooth((p - a) / (b - a));
    }
  }
  return k[k.length - 1][1];
}
function mix(c1: string, c2: string, t: number) {
  const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}
const r1 = (n: number) => Math.round(n * 10) / 10;

const SKIN = "#c98b5b";
const HAIR = "#241812";

/** Which of the three chapters is showing (0, 1 or 2). */
export const chapterAt = (p: number) => (p < 0.34 ? 0 : p < 0.7 ? 1 : 2);

// ---------- the main character ----------
type Pose = {
  x: number; y: number; // feet position
  lt: number; lk: number; rt: number; rk: number; // leg: thigh angle, knee bend (deg)
  la: number; le: number; ra: number; re: number; // arm: shoulder angle, elbow bend (deg)
  suit: number; // 0 = T-shirt and jeans, 1 = 3-piece suit
  mood: number; // -1 worried … 1 overjoyed
  tilt: number; // head tilt (deg)
};

function Limb({ K, x, y, a, b, l1, l2, w, c1, c2, end }: {
  K: SvgKit; x: number; y: number; a: number; b: number; l1: number; l2: number; w: number;
  c1: string; c2: string; end: ReactNode;
}) {
  const { G, Line } = K;
  return (
    <G transform={`translate(${r1(x)},${r1(y)}) rotate(${r1(a)})`}>
      <G transform={`translate(0,${l1}) rotate(${r1(b)})`}>
        <Line x1={0} y1={0} x2={0} y2={l2} stroke={c2} strokeWidth={w} strokeLinecap="round" />
        <G transform={`translate(0,${l2})`}>{end}</G>
      </G>
      <Line x1={0} y1={0} x2={0} y2={l1} stroke={c1} strokeWidth={w + 0.5} strokeLinecap="round" />
    </G>
  );
}

function Person({ K, P, hold }: { K: SvgKit; P: Pose; hold?: ReactNode }) {
  const { G, Path, Circle, Rect, Ellipse, Line } = K;
  const s = P.suit;
  const top = mix("#f97316", "#1f2a44", s); // orange T-shirt → navy coat
  const pants = mix("#3f6ea8", "#1f2a44", s); // denim → navy trousers
  const forearm = mix(SKIN, "#1f2a44", s); // bare forearm → coat sleeve
  const shoe = mix("#f1f5f9", "#111111", s); // white sneakers → black formal shoes
  const m = P.mood;
  const shoeEl = <Ellipse cx={4} cy={2} rx={8} ry={4} fill={shoe} stroke="#334155" strokeWidth={0.8} />;
  const hand = <Circle cx={0} cy={2} r={4.6} fill={SKIN} />;
  return (
    <G transform={`translate(${r1(P.x)},${r1(P.y)})`}>
      {/* shadow */}
      <Ellipse cx={0} cy={GROUND - P.y + 2} rx={24} ry={4} fill="#000" opacity={0.12} />
      {/* back arm (left) */}
      <Limb K={K} x={-16} y={-104} a={P.la} b={P.le} l1={24} l2={22} w={9} c1={top} c2={forearm} end={hand} />
      {/* legs */}
      <Limb K={K} x={-7} y={-62} a={P.lt} b={P.lk} l1={30} l2={28} w={11} c1={pants} c2={pants} end={shoeEl} />
      <Limb K={K} x={7} y={-62} a={P.rt} b={P.rk} l1={30} l2={28} w={11} c1={pants} c2={pants} end={shoeEl} />
      {/* torso */}
      <Path d="M-18 -108 Q-19 -113 -12 -114 L12 -114 Q19 -113 18 -108 L17 -60 Q0 -56 -17 -60 Z" fill={top} />
      {/* jeans belt + T-shirt hem (fade out) */}
      <G opacity={1 - s}>
        <Path d="M-17 -62 Q0 -58 17 -62" stroke="#c2410c" strokeWidth={2} fill="none" />
        <Path d="M-6 -113 Q0 -106 6 -113" stroke="#c2410c" strokeWidth={1.6} fill="none" />
        <Rect x={-9} y={-98} width={18} height={10} rx={3} fill="#fff" opacity={0.9} />
        <Path d="M-5 -93 L0 -96 L5 -93" stroke="#f97316" strokeWidth={1.6} fill="none" />
      </G>
      {/* 3-piece suit details (fade in): shirt, tie, waistcoat, lapels, buttons */}
      <G opacity={s}>
        <Path d="M-9 -114 L0 -86 L9 -114 Z" fill="#ffffff" />
        <Path d="M-10 -112 L0 -74 L10 -112 L7 -114 L0 -96 L-7 -114 Z" fill="#6b7280" />
        <Path d="M-2.4 -112 L2.4 -112 L3.4 -90 L0 -84 L-3.4 -90 Z" fill="#dc2626" />
        <Path d="M-12 -114 L-3 -82 M12 -114 L3 -82" stroke="#0f172a" strokeWidth={1.4} fill="none" />
        <Circle cx={0} cy={-79} r={1.3} fill="#e2e8f0" />
        <Circle cx={0} cy={-72} r={1.3} fill="#e2e8f0" />
        <Path d="M10 -104 L15 -104" stroke="#f8fafc" strokeWidth={1.4} />
      </G>
      {/* neck + head */}
      <Rect x={-4.5} y={-120} width={9} height={8} fill={SKIN} />
      <G transform={`rotate(${r1(P.tilt)} 0 -120)`}>
        <Circle cx={0} cy={-133} r={15} fill={SKIN} />
        <Circle cx={-15} cy={-132} r={3} fill={SKIN} />
        <Circle cx={15} cy={-132} r={3} fill={SKIN} />
        {/* hair: messy in scene 1, neatly combed with a side part in the suit */}
        <Path d={`M-15 -134 Q-17 -152 0 -151 Q17 -152 15 -134 Q${r1(10 - 4 * s)} -${r1(144 - 2 * s)} 2 -144 Q-6 -${r1(141 + s)} -15 -134 Z`} fill={HAIR} />
        <G opacity={1 - s}>
          <Path d="M-6 -150 L-3 -156 L0 -150 M2 -150 L6 -155 L7 -149" stroke={HAIR} strokeWidth={2.2} fill={HAIR} strokeLinejoin="round" />
        </G>
        {/* eyebrows: slanted when worried, raised when happy */}
        <Line x1={-9} y1={r1(-138 - 2 * m + (m < 0 ? 2 : 0))} x2={-3} y2={r1(-138 + (m < 0 ? -1.5 : 0) - m)} stroke={HAIR} strokeWidth={1.6} strokeLinecap="round" />
        <Line x1={3} y1={r1(-138 + (m < 0 ? -1.5 : 0) - m)} x2={9} y2={r1(-138 - 2 * m + (m < 0 ? 2 : 0))} stroke={HAIR} strokeWidth={1.6} strokeLinecap="round" />
        {/* eyes: closed happy arcs at full joy */}
        {m > 0.85 ? (
          <>
            <Path d="M-8 -132 Q-6 -135 -4 -132" stroke="#111" strokeWidth={1.6} fill="none" strokeLinecap="round" />
            <Path d="M4 -132 Q6 -135 8 -132" stroke="#111" strokeWidth={1.6} fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <Circle cx={-6} cy={-132} r={1.7} fill="#111" />
            <Circle cx={6} cy={-132} r={1.7} fill="#111" />
          </>
        )}
        {/* mouth: frown → smile → big open laugh */}
        {m > 0.85 ? (
          <Path d="M-6 -126 Q0 -117 6 -126 Z" fill="#7f1d1d" />
        ) : (
          <Path d={`M-5 ${r1(-124 + (m < 0 ? 1.5 : 0))} Q0 ${r1(-124 + 5 * m)} 5 ${r1(-124 + (m < 0 ? 1.5 : 0))}`} stroke="#5b2a12" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        )}
        {/* sweat drop when worried */}
        <Path d="M13 -144 Q16 -139 13 -137 Q10 -139 13 -144 Z" fill="#7dd3fc" opacity={clamp(-m)} />
      </G>
      {/* front arm (right) with whatever he is holding */}
      <Limb K={K} x={16} y={-104} a={P.ra} b={P.re} l1={24} l2={22} w={9} c1={top} c2={forearm}
        end={<G>{hold}{hand}</G>} />
    </G>
  );
}

// ---------- the interviewer (seated behind a desk) ----------
function Interviewer({ K, x, reach, nod }: { K: SvgKit; x: number; reach: number; nod: number }) {
  const { G, Path, Circle, Rect, Line } = K;
  return (
    <G transform={`translate(${x},${GROUND})`}>
      {/* chair back */}
      <Rect x={-4} y={-112} width={34} height={64} rx={8} fill="#334155" />
      <Path d="M-16 -104 Q-17 -110 -10 -111 L10 -111 Q17 -110 16 -104 L15 -52 L-15 -52 Z" fill="#7c3aed" />
      <Path d="M-6 -110 L0 -96 L6 -110 Z" fill="#fff" />
      <Rect x={-4} y={-118} width={8} height={8} fill="#a56a43" />
      <G transform={`rotate(${r1(nod)} 0 -118)`}>
        <Circle cx={0} cy={-131} r={14} fill="#a56a43" />
        <Path d="M-15 -128 Q-18 -148 0 -147 Q18 -148 15 -128 Q12 -140 0 -140 Q-12 -140 -15 -128 Z" fill="#111827" />
        <Circle cx={11} cy={-148} r={6} fill="#111827" />
        <Circle cx={-5} cy={-130} r={1.5} fill="#111" />
        <Circle cx={5} cy={-130} r={1.5} fill="#111" />
        <Path d="M-6 -133.5 L-3 -134 M3 -134 L6 -133.5" stroke="#111" strokeWidth={1} />
        <Path d="M-4 -123 Q0 -120 4 -123" stroke="#5b2a12" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        {/* glasses */}
        <Circle cx={-5} cy={-130} r={4} stroke="#111" strokeWidth={1} fill="none" />
        <Circle cx={5} cy={-130} r={4} stroke="#111" strokeWidth={1} fill="none" />
        <Line x1={-1} y1={-130} x2={1} y2={-130} stroke="#111" strokeWidth={1} />
      </G>
      {/* arm reaching out for the handshake */}
      <G transform={`translate(-14,-100) rotate(${r1(20 + 50 * reach)})`}>
        <Line x1={0} y1={0} x2={0} y2={24} stroke="#7c3aed" strokeWidth={9} strokeLinecap="round" />
        <G transform={`translate(0,24) rotate(${r1(-20 + 30 * reach)})`}>
          <Line x1={0} y1={0} x2={0} y2={22} stroke="#7c3aed" strokeWidth={8.5} strokeLinecap="round" />
          <Circle cx={0} cy={24} r={4.4} fill="#a56a43" />
        </G>
      </G>
      {/* desk */}
      <Rect x={-58} y={-56} width={92} height={8} rx={2} fill="#92400e" />
      <Rect x={-54} y={-48} width={84} height={48} fill="#b45309" />
      <Rect x={-48} y={-40} width={30} height={14} rx={2} fill="#d97706" />
      <Circle cx={-33} cy={-33} r={1.6} fill="#fde68a" />
      {/* laptop + papers */}
      <Path d="M-40 -56 L-36 -72 L-12 -72 L-14 -56 Z" fill="#475569" />
      <Rect x={-46} y={-58} width={36} height={3} rx={1} fill="#64748b" />
      <Rect x={6} y={-59} width={18} height={3} fill="#f8fafc" />
    </G>
  );
}

// ---------- backgrounds ----------
function Street({ K }: { K: SvgKit }) {
  const { G, Rect, Circle, Path, Text } = K;
  return (
    <G>
      <Rect x={0} y={0} width={W} height={H} fill="#e0f2fe" />
      <Circle cx={300} cy={52} r={22} fill="#fde68a" />
      {/* city */}
      {[[10, 120, 40], [55, 95, 34], [95, 135, 44], [145, 80, 30], [182, 112, 50], [238, 92, 36], [280, 128, 44], [326, 100, 34]].map(([x, h, w], i) => (
        <G key={i}>
          <Rect x={x} y={GROUND - 30 - h} width={w} height={h + 30} fill={i % 2 ? "#cbd5e1" : "#94a3b8"} />
          {Array.from({ length: Math.floor(h / 22) }).map((_, j) => (
            <Rect key={j} x={x + 7} y={GROUND - 22 - h + j * 22} width={w - 14} height={7} rx={1} fill="#f1f5f9" opacity={0.7} />
          ))}
        </G>
      ))}
      {/* "Hiring?" board with question marks */}
      <G transform="translate(250,148)">
        <Rect x={0} y={0} width={78} height={40} rx={4} fill="#fff" stroke="#94a3b8" />
        <Text x={39} y={17} fontSize={11} fontWeight="700" fill="#0f172a" textAnchor="middle">NO VACANCY</Text>
        <Text x={39} y={32} fontSize={9} fill="#ef4444" textAnchor="middle">try again later</Text>
        <Rect x={36} y={40} width={5} height={64} fill="#64748b" />
      </G>
      <Rect x={0} y={GROUND} width={W} height={H - GROUND} fill="#64748b" />
      <Rect x={0} y={GROUND} width={W} height={5} fill="#cbd5e1" />
      <Path d={`M0 ${GROUND + 26} L${W} ${GROUND + 26}`} stroke="#f8fafc" strokeWidth={3} strokeDasharray="18 14" />
    </G>
  );
}

function Office({ K }: { K: SvgKit }) {
  const { G, Rect, Circle, Path, Line, Text } = K;
  return (
    <G>
      <Rect x={0} y={0} width={W} height={H} fill="#fef3c7" />
      <Rect x={0} y={GROUND - 30} width={W} height={30} fill="#fde68a" />
      {/* window */}
      <Rect x={24} y={34} width={96} height={86} rx={4} fill="#bae6fd" stroke="#f8fafc" strokeWidth={5} />
      <Line x1={72} y1={34} x2={72} y2={120} stroke="#f8fafc" strokeWidth={4} />
      <Line x1={24} y1={77} x2={120} y2={77} stroke="#f8fafc" strokeWidth={4} />
      {/* company sign */}
      <G transform="translate(156,40)">
        <Rect x={0} y={0} width={96} height={34} rx={8} fill="#111827" />
        <Text x={48} y={22} fontSize={13} fontWeight="800" fill="#f97316" textAnchor="middle">INTERVIEW</Text>
      </G>
      {/* clock */}
      <Circle cx={312} cy={58} r={18} fill="#fff" stroke="#111827" strokeWidth={3} />
      <Path d="M312 58 L312 46 M312 58 L321 62" stroke="#111827" strokeWidth={2} strokeLinecap="round" />
      {/* plant */}
      <G transform={`translate(30,${GROUND})`}>
        <Path d="M-12 0 L-9 -24 L9 -24 L12 0 Z" fill="#c2410c" />
        <Path d="M0 -24 Q-18 -50 -10 -66 Q-2 -44 0 -24 Q4 -56 16 -64 Q14 -40 0 -24" fill="#16a34a" />
      </G>
      <Rect x={0} y={GROUND} width={W} height={H - GROUND} fill="#a16207" />
    </G>
  );
}

function Party({ K, p }: { K: SvgKit; p: number }) {
  const { G, Rect, Path, Text, Circle } = K;
  const t = clamp((p - 0.72) / 0.28);
  const colors = ["#f97316", "#facc15", "#22c55e", "#3b82f6", "#ec4899", "#a855f7"];
  return (
    <G>
      <Rect x={0} y={0} width={W} height={H} fill="#fff7ed" />
      {/* sun rays */}
      {Array.from({ length: 12 }).map((_, i) => (
        <Path key={i} transform={`rotate(${r1(i * 30 + t * 60)} 180 150)`} d="M180 150 L170 -60 L190 -60 Z" fill="#fed7aa" opacity={0.7} />
      ))}
      {/* banner */}
      <G transform="translate(180,40)">
        <Path d="M-112 -6 L112 -6 L100 12 L112 30 L-112 30 L-100 12 Z" fill="#16a34a" />
        <Text x={0} y={19} fontSize={17} fontWeight="900" fill="#fff" textAnchor="middle">SELECTED! 🎉</Text>
      </G>
      {/* confetti */}
      {Array.from({ length: 46 }).map((_, i) => {
        const x = (i * 83) % W;
        const y = ((i * 47) % 260 + t * 520) % 300 - 10;
        const c = colors[i % colors.length];
        return i % 3 ? (
          <Rect key={i} x={x} y={y} width={6} height={3} fill={c} transform={`rotate(${r1((i * 40 + t * 720) % 360)} ${x + 3} ${r1(y + 1.5)})`} />
        ) : (
          <Circle key={i} cx={x} cy={r1(y)} r={2.4} fill={c} />
        );
      })}
      <Rect x={0} y={GROUND} width={W} height={H - GROUND} fill="#fdba74" />
    </G>
  );
}

function Bubble({ K, x, y, text, op, w = 92, color = "#0f172a" }: { K: SvgKit; x: number; y: number; text: string; op: number; w?: number; color?: string }) {
  const { G, Rect, Path, Text } = K;
  if (op <= 0.01) return null;
  return (
    <G opacity={op} transform={`translate(${r1(x)},${r1(y)})`}>
      <Rect x={-w / 2} y={-18} width={w} height={26} rx={13} fill="#fff" stroke="#cbd5e1" />
      <Path d="M-6 8 L0 18 L6 8 Z" fill="#fff" />
      <Text x={0} y={0} fontSize={11} fontWeight="700" fill={color} textAnchor="middle">{text}</Text>
    </G>
  );
}

/** Draws the whole story at progress p (0 → 1). */
export function JourneyArt({ K, p, width = "100%", height }: { K: SvgKit; p: number; width?: number | string; height?: number | string }) {
  const { Svg, G, Rect, Path, Circle, Text } = K;
  p = clamp(p);

  // Background cross-fades
  const office = seg(p, 0.3, 0.38);
  const party = seg(p, 0.76, 0.82);

  // Where he stands and how
  const x = keys(p, [[0, 62], [0.3, 150], [0.72, 150], [0.79, 186], [1, 180]]);
  const sit = keys(p, [[0, 0], [0.4, 0], [0.47, 1], [0.66, 1], [0.72, 0]]);
  const walking = (1 - seg(p, 0.27, 0.31)) + (seg(p, 0.72, 0.74) - seg(p, 0.77, 0.79));
  const step = Math.sin(p * Math.PI * 2 * 10) * 24 * clamp(walking);
  const party3 = seg(p, 0.82, 0.86);
  const jump = Math.abs(Math.sin(p * Math.PI * 2 * 4)) * 22 * party3;
  const suit = seg(p, 0.33, 0.39);
  const mood = keys(p, [[0, -0.9], [0.3, -0.6], [0.4, 0.4], [0.66, 0.55], [0.76, 0.9], [1, 1]]);
  const shake = seg(p, 0.73, 0.77) - seg(p, 0.79, 0.82);
  const talk = Math.sin(p * Math.PI * 2 * 14) * 12 * (seg(p, 0.47, 0.5) - seg(p, 0.64, 0.66));

  // Legs: walk swing, sit (thigh forward, shin down), tuck while jumping
  const lt = -step * (1 - sit) - 90 * sit + 14 * party3 * (jump > 4 ? 1 : 0);
  const rt = step * (1 - sit) - 90 * sit - 14 * party3 * (jump > 4 ? 1 : 0);
  const lk = Math.max(0, step) * 0.8 * (1 - sit) + 90 * sit;
  const rk = Math.max(0, -step) * 0.8 * (1 - sit) + 90 * sit;

  // Arms. Right arm: phone in front of face → gestures while talking → handshake → raised fist.
  const phone = 1 - seg(p, 0.26, 0.32);
  const raise = party3;
  const ra = -18 * phone + (-30 + talk) * sit + -78 * shake + -165 * raise + (1 - phone - sit - shake - raise > 0 ? step * 0.6 : 0);
  const re = -122 * phone + -75 * sit + -8 * shake + -15 * raise;
  const la = step * 0.6 * (1 - sit) + -20 * sit + 165 * raise;
  const le = -10 + -40 * sit + 15 * raise;

  const pose: Pose = {
    x, y: GROUND + 30 * sit - jump,
    lt, lk, rt, rk, la, le, ra, re,
    suit, mood, tilt: keys(p, [[0, 8], [0.28, 8], [0.36, 0], [1, 0]]) + Math.sin(p * 40) * 3 * party3,
  };

  // Things in his right hand
  const hold = (
    <>
      <G opacity={phone}>
        <Rect x={-5} y={-12} width={10} height={17} rx={2} fill="#0f172a" />
        <Rect x={-3.5} y={-10} width={7} height={11} rx={1} fill="#38bdf8" />
      </G>
    </>
  );

  // Sparkles while he changes clothes
  const sparkle = seg(p, 0.31, 0.35) - seg(p, 0.38, 0.42);
  const offer = seg(p, 0.79, 0.83);

  return (
    <Svg width={width} height={height} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
      <Street K={K} />
      {office > 0 && <G opacity={office}><Office K={K} /></G>}
      {party > 0 && <G opacity={party}><Party K={K} p={p} /></G>}

      {/* candidate's chair */}
      <G opacity={office * (1 - party)} transform={`translate(140,${GROUND})`}>
        <Rect x={-16} y={-96} width={8} height={66} rx={3} fill="#334155" />
        <Rect x={-18} y={-34} width={40} height={8} rx={3} fill="#475569" />
        <Rect x={-14} y={-26} width={4} height={26} fill="#334155" />
        <Rect x={14} y={-26} width={4} height={26} fill="#334155" />
      </G>

      {/* interviewer */}
      {office * (1 - party) > 0.01 && (
        <G opacity={office * (1 - party)}>
          <Interviewer K={K} x={258} reach={shake} nod={Math.sin(p * 90) * 4 * sit} />
        </G>
      )}

      <Person K={K} P={pose} hold={hold} />

      {/* chair front edge drawn over his legs so he sits "in" it */}
      {sit > 0.5 && <Rect x={122} y={GROUND - 34} width={40} height={6} rx={3} fill="#475569" opacity={office * (1 - party)} />}

      {/* offer letter flying in */}
      {offer > 0.01 && (
        <G opacity={offer} transform={`translate(${r1(250 - 20 * offer)},${r1(170 - 40 * offer)}) rotate(${r1(-12 + 12 * offer)})`}>
          <Rect x={-22} y={-28} width={44} height={56} rx={3} fill="#fff" stroke="#16a34a" strokeWidth={2} />
          <Text x={0} y={-13} fontSize={7.5} fontWeight="800" fill="#16a34a" textAnchor="middle">OFFER</Text>
          <Text x={0} y={-4} fontSize={7.5} fontWeight="800" fill="#16a34a" textAnchor="middle">LETTER</Text>
          <Path d="M-14 6 L14 6 M-14 12 L14 12 M-14 18 L6 18" stroke="#cbd5e1" strokeWidth={2} />
        </G>
      )}

      {sparkle > 0.01 && (
        <G opacity={sparkle}>
          {Array.from({ length: 10 }).map((_, i) => {
            const a = (i / 10) * Math.PI * 2 + p * 20;
            const d = 40 + 20 * Math.sin(i * 2.1 + p * 30);
            const sx = 150 + Math.cos(a) * d;
            const sy = GROUND - 80 + Math.sin(a) * d * 1.3;
            return <Path key={i} d={`M${r1(sx)} ${r1(sy - 7)} L${r1(sx + 2)} ${r1(sy - 2)} L${r1(sx + 7)} ${r1(sy)} L${r1(sx + 2)} ${r1(sy + 2)} L${r1(sx)} ${r1(sy + 7)} L${r1(sx - 2)} ${r1(sy + 2)} L${r1(sx - 7)} ${r1(sy)} L${r1(sx - 2)} ${r1(sy - 2)} Z`} fill="#facc15" />;
          })}
          <Circle cx={150} cy={GROUND - 80} r={70} fill="#fff" opacity={0.35 * sparkle} />
        </G>
      )}

      {/* speech / thought bubbles */}
      <Bubble K={K} x={x + 4} y={pose.y - 172} text="Job kahan milegi? 😟" w={120} op={1 - seg(p, 0.2, 0.27)} />
      <Bubble K={K} x={150} y={GROUND - 190} text="Suit up! 👔" w={84} op={sparkle} />
      <Bubble K={K} x={150} y={GROUND - 152} text="I can do this job!" w={116} op={seg(p, 0.48, 0.51) - seg(p, 0.58, 0.6)} />
      <Bubble K={K} x={250} y={GROUND - 178} text="You're hired! 🤝" w={104} color="#16a34a" op={seg(p, 0.62, 0.66) - seg(p, 0.76, 0.79)} />
      <Bubble K={K} x={x - 82} y={pose.y - 150} text="Job mil gayi! 🥳" w={112} color="#ea580c" op={seg(p, 0.86, 0.9)} />
    </Svg>
  );
}
