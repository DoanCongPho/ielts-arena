// Tết ornaments drawn as inline SVG. Single ornaments sit on a 64×64 grid;
// the big pieces (branches, drum, goat) have their own viewBox. Colors come
// from the --tet-* tokens (tokens.css) via inline `fill`/`stroke` styles —
// a var() is only reliable in CSS, not in an SVG presentation attribute.

const RED = 'var(--tet-red-600)';
const RED_DARK = 'var(--tet-red-800)';
const GOLD = 'var(--tet-gold-500)';
const GOLD_LIGHT = 'var(--tet-gold-300)';
const GOLD_DARK = 'var(--tet-gold-700)';
const PAPER = 'var(--tet-paper)';
const LEAF = 'var(--tet-leaf-600)';
const LEAF_DARK = 'var(--tet-leaf-800)';
const BARK = 'var(--tet-bark)';
const INK = 'var(--ink-900)';

const fill = (color) => ({ style: { fill: color } });
const stroke = (color, width, extra = {}) => ({
  style: { stroke: color, strokeWidth: width, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', ...extra },
});
const polar = (r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
};
const range = (n) => Array.from({ length: n }, (_, i) => i);

function Svg({ size = 64, className = '', children, viewBox = '0 0 64 64' }) {
  const [, , w, h] = viewBox.split(' ').map(Number);
  return (
    <svg
      className={`tet-ornament ${className}`.trim()}
      width={size}
      height={(size * h) / w}
      viewBox={viewBox}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

// --- Blossoms ----------------------------------------------------------

const BLOSSOM = {
  dao: { petal: 'var(--tet-dao-500)', inner: 'var(--tet-dao-300)', heart: 'var(--tet-dao-700)' },
  mai: { petal: 'var(--tet-mai-500)', inner: 'var(--tet-mai-300)', heart: 'var(--tet-gold-700)' },
};

// Blossom is one five-petal flower centred on (x, y): pink hoa đào (the
// North's Tết flower) or yellow hoa mai (the South's).
export function Blossom({ kind = 'dao', x = 0, y = 0, r = 10, turn = 0 }) {
  const c = BLOSSOM[kind];
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${r / 10})`}>
      {range(5).map((i) => (
        <g key={i} transform={`rotate(${i * 72})`}>
          <path d="M0 0 C-6.4 -2.6 -6 -10 -1.4 -10.4 L0 -9.2 L1.4 -10.4 C6 -10 6.4 -2.6 0 0 Z" {...fill(c.petal)} />
          <path d="M0 -0.6 C-3 -2.8 -2.8 -6.6 0 -7.4 C2.8 -6.6 3 -2.8 0 -0.6 Z" {...fill(c.inner)} />
        </g>
      ))}
      {range(5).map((i) => {
        const [px, py] = polar(4, i * 72 + 36);
        return (
          <g key={i}>
            <path d={`M0 0 L${px} ${py}`} {...stroke(c.heart, 0.5)} />
            <circle cx={px} cy={py} r="0.8" {...fill(c.heart)} />
          </g>
        );
      })}
      <circle r="1.7" {...fill(c.heart)} />
    </g>
  );
}

function Bud({ kind, x, y, r = 4, turn = 0 }) {
  const c = BLOSSOM[kind];
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${r / 4})`}>
      <path d="M0 3 C-4 1 -3.4 -4 0 -5.4 C3.4 -4 4 1 0 3 Z" {...fill(c.petal)} />
      <path d="M0 3.4 C-2.8 3 -3 0.6 -2.2 -0.4 L0 1.4 L2.2 -0.4 C3 0.6 2.8 3 0 3.4 Z" {...fill(LEAF)} />
    </g>
  );
}

function Leaf({ x, y, len = 14, turn = 0, color = LEAF }) {
  return (
    <path
      transform={`translate(${x} ${y}) rotate(${turn}) scale(${len / 14})`}
      d="M0 0 C-4 -4 -3.4 -10 0 -14 C3.4 -10 4 -4 0 0 Z"
      {...fill(color)}
    />
  );
}

// --- The flowering branch ----------------------------------------------

// Limbs of the branch: a gnarled main bough reaching in from the top-left
// corner, with twigs off it. [path, width].
const LIMBS = [
  ['M-10 34 C48 30 74 62 118 66 C168 70 190 52 238 74 C280 94 300 128 352 134', 13],
  ['M118 66 C146 92 150 132 184 158 C204 174 210 200 214 226', 8],
  ['M58 44 C70 84 60 116 76 150 C84 168 82 186 78 202', 7],
  ['M238 74 C262 58 286 60 316 38 C330 28 348 28 362 20', 6],
  ['M184 158 C214 160 232 176 262 178', 4.5],
  ['M76 150 C94 162 104 178 122 186', 4],
  ['M300 116 C306 140 322 156 326 180', 4],
  ['M168 60 C182 42 196 34 214 14', 4.5],
];
// Flowers along those limbs: [x, y, radius, turn].
const FLOWERS = [
  [66, 52, 15, 10], [96, 72, 11, 40], [132, 58, 17, 0], [150, 96, 13, 22], [170, 138, 16, 55],
  [196, 60, 14, 30], [232, 82, 18, 12], [270, 100, 13, 48], [306, 122, 16, 5], [350, 136, 14, 33],
  [196, 176, 12, 8], [214, 222, 15, 26], [238, 172, 13, 60], [264, 180, 11, 18], [68, 104, 13, 36],
  [80, 150, 16, 14], [80, 202, 13, 50], [120, 186, 12, 20], [284, 56, 14, 25], [324, 36, 12, 52],
  [362, 20, 13, 7], [316, 156, 11, 41], [326, 184, 12, 16], [196, 34, 11, 28], [216, 12, 12, 3],
];
const BUDS = [
  [112, 96, -160], [206, 204, 100], [250, 60, 10], [344, 48, 120], [98, 172, 40], [60, 176, -120],
  [288, 178, 90], [178, 40, -40], [374, 146, 110], [336, 142, 20], [28, 28, 10], [186, 84, 160],
];
const LEAVES = [
  [142, 74, 60], [208, 66, 20], [256, 90, 150], [180, 154, -100], [72, 128, 80], [334, 134, 10],
  [300, 48, 170], [104, 180, 190], [220, 176, 200], [312, 146, -70], [44, 38, 160], [190, 46, 80],
];

// BlossomBranch is a bough of hoa đào or hoa mai growing out of the
// top-left corner of its box (mirror it with CSS for the other side).
export function BlossomBranch({ kind = 'dao', className = '' }) {
  return (
    <svg className={`tet-branch ${className}`.trim()} viewBox="0 0 400 250" aria-hidden="true">
      {LIMBS.map(([d, w], i) => (
        <path key={i} d={d} {...stroke(BARK, w)} />
      ))}
      {LIMBS.slice(0, 4).map(([d, w], i) => (
        <path key={i} d={d} transform="translate(-1 -2.5)" {...stroke('var(--tet-bark-light)', w * 0.22, { strokeDasharray: '26 14 8 18' })} />
      ))}
      {LEAVES.map(([x, y, t], i) => (
        <Leaf key={i} x={x} y={y} turn={t} len={kind === 'mai' ? 17 : 20} color={i % 2 ? LEAF : 'var(--tet-leaf-400)'} />
      ))}
      {BUDS.map(([x, y, t], i) => (
        <Bud key={i} kind={kind} x={x} y={y} turn={t} r={5} />
      ))}
      {FLOWERS.map(([x, y, r, t], i) => (
        <Blossom key={i} kind={kind} x={x} y={y} r={r} turn={t} />
      ))}
    </svg>
  );
}

// --- Single ornaments --------------------------------------------------

export function DaoFlower(props) {
  return (
    <Svg {...props}>
      <Leaf x={32} y={32} len={30} turn={36} />
      <Leaf x={32} y={32} len={30} turn={-108} color={LEAF_DARK} />
      <Blossom kind="dao" x={32} y={32} r={25} />
    </Svg>
  );
}

export function MaiFlower(props) {
  return (
    <Svg {...props}>
      <Leaf x={32} y={32} len={30} turn={36} />
      <Leaf x={32} y={32} len={30} turn={180} color={LEAF_DARK} />
      <Blossom kind="mai" x={32} y={32} r={25} />
    </Svg>
  );
}

// BanhChung: the square green sticky-rice cake, tied with bamboo string.
export function BanhChung(props) {
  return (
    <Svg {...props}>
      <path d="M8 20 L32 10 L56 20 L32 31 Z" {...fill('var(--tet-leaf-400)')} />
      <path d="M8 20 L32 31 V56 L8 44 Z" {...fill(LEAF)} />
      <path d="M56 20 L32 31 V56 L56 44 Z" {...fill(LEAF_DARK)} />
      <path d="M16 23.6 V48 M24 27.4 V52 M8 28 L32 39.4 M8 36 L32 47.6" {...stroke(GOLD_LIGHT, 1.5)} />
      <path d="M48 23.6 V48 M40 27.4 V52 M56 28 L32 39.4 M56 36 L32 47.6" {...stroke(GOLD, 1.5)} />
      <path d="M16 23.6 L40 13.3 M24 27.4 L48 16.7 M48 23.6 L24 13.3 M40 27.4 L16 16.7" {...stroke(GOLD_LIGHT, 1.5)} />
      <path d="M32 21 C27 13 20 16 26 20 Z M32 21 C37 13 44 16 38 20 Z" {...fill(RED)} />
      <circle cx="32" cy="20.5" r="2.2" {...fill(RED_DARK)} />
    </Svg>
  );
}

// LiXi: a red envelope of lucky money.
export function LiXi(props) {
  return (
    <Svg {...props}>
      <g transform="rotate(8 32 32)">
        <rect x="16" y="6" width="32" height="52" rx="3" {...fill(RED)} />
        <path d="M16 9 A3 3 0 0 1 19 6 H45 A3 3 0 0 1 48 9 V14 Q32 27 16 14 Z" {...fill(RED_DARK)} />
        <path d="M16 14 Q32 27 48 14" {...stroke(GOLD, 1.4)} />
        <rect x="19" y="9" width="26" height="46" rx="1.5" {...stroke(GOLD, 0.9)} />
        <circle cx="32" cy="37" r="10" {...fill(GOLD)} />
        <circle cx="32" cy="37" r="8" {...stroke(GOLD_DARK, 0.9)} />
        <Blossom kind="mai" x={32} y={37} r={6.4} />
        <circle cx="32" cy="20.4" r="2.6" {...fill(GOLD)} />
      </g>
    </Svg>
  );
}

// Lantern: a round red silk lantern with gold ribs and a tassel. `word`
// is written on it.
export function Lantern({ word = '', ...props }) {
  return (
    <Svg viewBox="0 0 64 104" {...props}>
      <path d="M32 0 V12" {...stroke(GOLD_DARK, 1.6)} />
      <rect x="22" y="11" width="20" height="6" rx="2" {...fill(GOLD)} />
      <ellipse cx="32" cy="38" rx="29" ry="22" {...fill(RED)} />
      <ellipse cx="32" cy="38" rx="19" ry="22" {...stroke(RED_DARK, 1.2)} />
      <ellipse cx="32" cy="38" rx="8" ry="22" {...stroke(RED_DARK, 1.2)} />
      <ellipse cx="20" cy="29" rx="8" ry="6" {...fill('var(--tet-gold-300)')} opacity="0.28" />
      <path d="M5.5 29 Q32 37 58.5 29 M5.5 47 Q32 55 58.5 47" {...stroke(GOLD, 1.2)} />
      {word && (
        <text
          x="32"
          y="46"
          textAnchor="middle"
          style={{ fill: GOLD_LIGHT, fontFamily: 'var(--font-tet)', fontSize: 21, fontWeight: 700 }}
        >
          {word}
        </text>
      )}
      <rect x="22" y="58" width="20" height="6" rx="2" {...fill(GOLD)} />
      <circle cx="32" cy="69" r="3.4" {...fill(GOLD_DARK)} />
      <path d="M32 72 V100 M28.6 73 L27 98 M35.4 73 L37 98 M25.6 74 L23 94 M38.4 74 L41 94" {...stroke(RED, 1.8)} />
      <rect x="27" y="72" width="10" height="4" rx="1" {...fill(GOLD)} />
    </Svg>
  );
}

// Firecrackers: a hanging string of red bangers.
export function Firecrackers({ pairs = 7, ...props }) {
  const h = 26 + pairs * 13;
  return (
    <Svg viewBox={`0 0 64 ${h}`} {...props}>
      <path d={`M32 0 V${h - 6}`} {...stroke(GOLD_DARK, 1.6)} />
      <path d="M32 4 L42 12 L32 20 L22 12 Z" {...fill(GOLD)} />
      <path d="M32 7.5 L37.6 12 L32 16.5 L26.4 12 Z" {...fill(RED)} />
      {range(pairs).flatMap((i) =>
        [-1, 1].map((side) => (
          <g key={`${i}${side}`} transform={`translate(32 ${22 + i * 13}) rotate(${side * -38})`}>
            <rect x={side < 0 ? -21 : 2} y="-1" width="19" height="9" rx="2" {...fill(i % 2 ? RED_DARK : RED)} />
            <rect x={side < 0 ? -21 : 17.5} y="-1" width="3.5" height="9" rx="1" {...fill(GOLD)} />
          </g>
        )),
      )}
    </Svg>
  );
}

// Watermelon: red inside for luck, cut open on the family altar.
export function Watermelon(props) {
  return (
    <Svg {...props}>
      <ellipse cx="32" cy="36" rx="28" ry="23" {...fill(LEAF_DARK)} />
      <path d="M12 21 Q8 36 13 52 M22 15.5 Q16 36 23 57 M32 13 V59 M42 15.5 Q48 36 41 57 M52 21 Q56 36 51 52" {...stroke('var(--tet-leaf-400)', 2.4)} />
      <rect x="20" y="24" width="24" height="24" rx="2" transform="rotate(45 32 36)" {...fill(RED)} />
      <text x="32" y="43" textAnchor="middle" style={{ fill: GOLD_LIGHT, fontFamily: 'var(--font-tet)', fontSize: 19, fontWeight: 700 }}>
        Lộc
      </text>
      <path d="M32 13 C31 8 34 6 37 5" {...stroke(BARK, 2.4)} />
    </Svg>
  );
}

// NonLa: the conical leaf hat, with a mai flower.
export function NonLa(props) {
  return (
    <Svg {...props}>
      <path d="M32 10 L62 44 Q32 56 2 44 Z" {...fill('var(--tet-gold-300)')} />
      <path d="M32 10 L2 44 Q14 49 24 50.4 Z" {...fill(PAPER)} opacity="0.75" />
      <path d="M25 18 Q32 21 39 18 M17.6 26.4 Q32 32 46.4 26.4 M10 35 Q32 43 54 35 M2 44 Q32 56 62 44" {...stroke(GOLD_DARK, 1.2)} />
      <Blossom kind="mai" x={44} y={38} r={9} />
    </Svg>
  );
}

// --- Mâm ngũ quả: the tray of five fruits ------------------------------

export function FruitTray(props) {
  return (
    <Svg viewBox="0 0 120 110" {...props}>
      {/* a hand of green bananas cradling the rest */}
      {range(7).map((i) => (
        <path
          key={i}
          d="M60 80 C50 62 50 40 56 26 L62 26 C62 44 66 62 70 78 Z"
          transform={`rotate(${(i - 3) * 19} 60 82)`}
          {...fill(i % 2 ? LEAF : 'var(--tet-leaf-400)')}
        />
      ))}
      <circle cx="60" cy="50" r="19" {...fill('var(--tet-mai-500)')} />
      <ellipse cx="53" cy="42" rx="6" ry="4" transform="rotate(-30 53 42)" {...fill(PAPER)} opacity="0.5" />
      <path d="M60 31 C58 26 62 24 66 22 C66 28 64 30 60 31 Z" {...fill(LEAF_DARK)} />
      <circle cx="38" cy="66" r="12" {...fill('var(--speaking-500)')} />
      <circle cx="84" cy="66" r="12" {...fill('var(--speaking-500)')} />
      <circle cx="35" cy="62" r="3" {...fill(PAPER)} opacity="0.45" />
      <circle cx="81" cy="62" r="3" {...fill(PAPER)} opacity="0.45" />
      <path d="M60 58 C48 58 46 74 60 80 C74 74 72 58 60 58 Z" {...fill(RED)} />
      <path d="M49 63 l-5 -3 M71 63 l5 -3 M48 70 l-5 0 M72 70 l5 0" {...stroke(LEAF, 2.6)} />
      <path d="M14 78 H106 Q102 92 78 93 H42 Q18 92 14 78 Z" {...fill(RED)} />
      <path d="M14 78 H106" {...stroke(GOLD, 3)} />
      <path d="M46 93 H74 L82 106 H38 Z" {...fill(RED_DARK)} />
      <path d="M36 106 H84" {...stroke(GOLD, 3)} />
      {[34, 47, 60, 73, 86].map((x) => (
        <circle key={x} cx={x} cy="86" r="2" {...fill(GOLD)} />
      ))}
    </Svg>
  );
}

// --- The golden goat of Đinh Mùi ---------------------------------------

export function Goat(props) {
  return (
    <Svg viewBox="0 0 200 190" {...props}>
      {/* tail, far legs */}
      <path d="M160 88 C176 74 186 80 182 92 C178 102 168 102 160 100 Z" {...fill(GOLD_LIGHT)} />
      <path d="M84 126 L80 172 H92 L98 128 Z M134 126 L138 172 H150 L150 122 Z" {...fill(GOLD_DARK)} />
      {/* body, with Đông Hồ style fleece curls */}
      <path d="M70 96 C72 70 100 66 122 68 C152 68 172 82 168 112 C166 136 140 142 116 141 C90 141 70 130 70 96 Z" {...fill(GOLD_LIGHT)} />
      <path d="M70 128 L64 174 H77 L88 132 Z M146 130 L152 174 H165 L164 118 Z" {...fill(GOLD_LIGHT)} />
      <path d="M63 168 H77.6 L77 176 H62 Z M151 168 H165 L166 176 H152 Z M80 167 H92.4 L92 173 H79.6 Z M137.6 167 H150 V173 H138 Z" {...fill(BARK)} />
      {[[104, 88], [128, 84], [150, 94], [94, 110], [118, 106], [142, 114], [112, 126], [134, 130]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x - 7} ${y} a7 7 0 1 1 7 7 a4 4 0 1 1 3.6 -5`} {...stroke(GOLD_DARK, 2)} />
      ))}
      {/* neck and head */}
      <path d="M66 126 C52 100 48 84 52 66 L86 60 C92 76 98 92 98 108 Z" {...fill(GOLD_LIGHT)} />
      <path d="M84 48 C104 44 112 54 114 62 C102 66 90 62 82 58 Z" {...fill(GOLD_DARK)} />
      <path d="M88 51 C100 49 106 55 108 60 C100 61 92 59 86 56 Z" {...fill('var(--tet-dao-300)')} />
      <path d="M50 30 C66 24 86 32 88 50 C89 66 72 72 56 78 C40 84 24 82 20 72 C17 63 28 58 34 50 C38 42 40 34 50 30 Z" {...fill(PAPER)} />
      <path d="M33 80 C34 92 40 100 48 106 C50 96 50 88 48 80 Z" {...fill(GOLD_DARK)} />
      <circle cx="53" cy="50" r="4.6" {...fill(INK)} />
      <circle cx="51.6" cy="48.4" r="1.5" {...fill(PAPER)} />
      <path d="M46 42 Q53 38 60 43" {...stroke(BARK, 2)} />
      <ellipse cx="25" cy="68" rx="2" ry="1.5" {...fill(BARK)} />
      <path d="M26 76 Q36 79 43 72" {...stroke(BARK, 2)} />
      <circle cx="58" cy="63" r="6" {...fill('var(--tet-dao-500)')} opacity="0.55" />
      {/* swept-back ridged horns */}
      <path d="M56 30 C58 10 80 2 98 14 C108 22 108 34 100 38 C100 26 88 18 78 22 C72 24 70 30 70 34 Z" {...fill(BARK)} />
      <path d="M62 20 L70 26 M71 11 L76 21 M84 9 L84 20 M96 14 L91 23 M103 23 L96 28" {...stroke(GOLD, 1.8)} />
      {/* red scarf with a lucky coin */}
      <path d="M50 88 Q72 104 97 90 L99 104 Q74 118 54 102 Z" {...fill(RED)} />
      <path d="M51 92 Q73 108 97.5 94" {...stroke(GOLD, 1.6)} />
      <path d="M64 106 L60 130 L68 126 L74 132 L75 108 Z" {...fill(RED_DARK)} />
      <circle cx="70" cy="110" r="9" {...fill(GOLD)} />
      <circle cx="70" cy="110" r="7" {...stroke(GOLD_DARK, 1)} />
      <rect x="67.4" y="107.4" width="5.2" height="5.2" {...fill(RED)} />
      <Blossom kind="dao" x={80} y={36} r={10} turn={15} />
    </Svg>
  );
}

// --- Cây nêu: the New Year pole ----------------------------------------

export function CayNeu(props) {
  return (
    <Svg viewBox="0 0 150 330" {...props}>
      <path d="M46 330 C46 230 44 120 60 50 C68 18 96 10 116 30" {...stroke(LEAF, 6)} />
      <path d="M46 290 h1 M45.6 240 h1 M46.4 190 h1 M48.6 140 h1 M53 92 h1" {...stroke(LEAF_DARK, 8)} />
      {[[60, 50, -70], [66, 34, -40], [80, 20, -10], [94, 16, 30], [104, 20, 70], [58, 66, -110], [112, 27, 100], [62, 46, 40]].map(([x, y, t], i) => (
        <Leaf key={i} x={x} y={y} turn={t} len={30} color={i % 2 ? LEAF : 'var(--tet-leaf-400)'} />
      ))}
      <path d="M116 30 V58" {...stroke(GOLD_DARK, 1.5)} />
      <ellipse cx="116" cy="60" rx="24" ry="5" {...stroke(GOLD, 2.4)} />
      {[94, 105, 116, 127, 138].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 62 V${78 + (i % 2) * 8}`} {...stroke(GOLD_DARK, 1.2)} />
          <path d={`M${x - 4} ${88 + (i % 2) * 8} q0 -11 4 -11 q4 0 4 11 Z`} {...fill(i % 2 ? RED : GOLD)} />
        </g>
      ))}
      <path d="M108 64 H124 V150 L116 142 L108 150 Z" {...fill(RED)} transform="translate(0 34)" />
      {['Phúc', 'Lộc', 'Thọ'].map((w, i) => (
        <text key={w} x="116" y={118 + i * 18} textAnchor="middle" style={{ fill: GOLD_LIGHT, fontFamily: 'var(--font-tet)', fontSize: 8.5, fontWeight: 700 }}>
          {w}
        </text>
      ))}
    </Svg>
  );
}

// --- Trống đồng: the face of a Đông Sơn bronze drum --------------------

// A chim Lạc in flight: long beak, crest, swept wings.
const LAC_BIRD =
  'M-15 0 L-5 -1.8 C-3 -4 0 -4.4 3 -3 L9 -9 L8 -2 C12 -1.6 15 -1 19 2 L9 1.6 L13 7 L4 2.6 C0 3.6 -3 2.4 -5 0.6 Z M-4 -2.4 L2 -7 L0 -2.6 Z';

export function BronzeDrum({ className = '', size }) {
  const ringR = [44, 56, 88, 100, 132, 144, 172, 186, 196];
  return (
    <svg className={`tet-drum ${className}`.trim()} width={size} height={size} viewBox="-200 -200 400 400" aria-hidden="true">
      <g style={{ fill: 'none', stroke: 'currentColor', strokeWidth: 1.4 }}>
        {ringR.map((r) => (
          <circle key={r} r={r} />
        ))}
      </g>
      <g style={{ fill: 'currentColor' }}>
        {/* the fourteen-pointed sun at the centre */}
        <polygon
          points={range(28)
            .map((i) => polar(i % 2 ? 15 : 42, (i * 360) / 28).map((v) => v.toFixed(2)).join(','))
            .join(' ')}
        />
        {/* tangent circles, saw teeth */}
        {range(36).map((i) => {
          const [x, y] = polar(50, i * 10);
          return <circle key={`a${i}`} cx={x} cy={y} r="2.6" />;
        })}
        {range(60).map((i) => (
          <path key={`b${i}`} d="M-3.6 -89 L0 -98.5 L3.6 -89 Z" transform={`rotate(${i * 6})`} />
        ))}
        {range(60).map((i) => {
          const [x, y] = polar(138, i * 6);
          return <circle key={`c${i}`} cx={x} cy={y} r="3" />;
        })}
        {range(90).map((i) => (
          <path key={`d${i}`} d="M-4 -187 L0 -195 L4 -187 Z" transform={`rotate(${i * 4})`} />
        ))}
        {/* deer-and-people ring, reduced to feathered figures */}
        {range(18).map((i) => (
          <path
            key={`e${i}`}
            d="M0 -104 L-3 -116 L-9 -126 L-2 -121 L0 -129 L2 -121 L9 -126 L3 -116 Z"
            transform={`rotate(${i * 20})`}
          />
        ))}
        {/* chim Lạc flying counter-clockwise, as on the Ngọc Lũ drum */}
        {range(18).map((i) => (
          <path key={`f${i}`} d={LAC_BIRD} transform={`rotate(${i * 20}) translate(0 -158) scale(1.3)`} />
        ))}
      </g>
    </svg>
  );
}

// --- Bands and borders --------------------------------------------------

// A string of silk cord with blossoms and small lanterns along it, the
// width of its container.
export function BlossomGarland({ count = 18, className = '' }) {
  return (
    <div className={`tet-garland ${className}`.trim()} aria-hidden="true">
      <svg className="tet-garland-cord" viewBox="0 0 100 10" preserveAspectRatio="none">
        <path
          d={range(count)
            .map((i) => {
              const x0 = (i / count) * 100;
              const x1 = ((i + 1) / count) * 100;
              return `${i === 0 ? 'M0 1' : ''} Q${(x0 + x1) / 2} 9 ${x1} 1`;
            })
            .join(' ')}
          style={{ stroke: GOLD, strokeWidth: 1.5, fill: 'none' }}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {range(count).map((i) => (
        <span key={i} className="tet-garland-item" style={{ left: `${((i + 0.5) / count) * 100}%`, '--sway-delay': `${(i % 5) * -0.7}s` }}>
          {i % 3 === 1 ? <Lantern size={17} /> : i % 3 === 0 ? <DaoFlower size={20} /> : <MaiFlower size={20} />}
        </span>
      ))}
    </div>
  );
}

// CornerFrame is a gold key-fret (hồi văn) border corner on each corner of
// its positioned parent, with a thin line between them.
const FRET = 'M2 58 V2 H58 M10 46 V10 H46 M18 34 V18 H34 V28 H26 M46 10 V18 H40 M10 46 H18 V40';
export function CornerFrame({ className = '', size = 44 }) {
  return (
    <span className={`tet-frame ${className}`.trim()} style={{ '--frame-corner': `${size}px` }} aria-hidden="true">
      {['tl', 'tr', 'bl', 'br'].map((c) => (
        <svg key={c} className={`tet-frame-${c}`} viewBox="0 0 60 60" width={size} height={size}>
          <path d={FRET} style={{ stroke: 'currentColor', strokeWidth: 2.6, fill: 'none' }} />
        </svg>
      ))}
    </span>
  );
}

// Câu đối: a pair of parallel verses on red paper, one syllable per line.
export function Couplet({ words, className = '' }) {
  return (
    <div className={`tet-couplet ${className}`.trim()} aria-hidden="true">
      <span className="tet-couplet-paper">
        {words.split(' ').map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </span>
    </div>
  );
}
