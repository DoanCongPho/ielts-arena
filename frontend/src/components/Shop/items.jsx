// Art for the XP shop's items, keyed by the catalog IDs the API serves
// (internal/feature/shop/catalog.go). Avatars are drawn on a 64×64 grid
// filling a circle; frames on a 100×100 grid around a portrait of radius
// 36 at the centre. Colors come from the theme tokens via inline styles.

import { Blossom } from '../TetLayer/art';

const RED = 'var(--xmas-red-600)';
const RED_DARK = 'var(--xmas-red-800)';
const GREEN = 'var(--xmas-green-600)';
const GREEN_DARK = 'var(--xmas-green-800)';
const GOLD = 'var(--xmas-gold-500)';
const GOLD_DARK = 'var(--gold-600)';
const SNOW = 'var(--surface-0)';
const BROWN = 'var(--xmas-brown-600)';
const SKIN = 'var(--xmas-skin)';
const ICE = 'var(--xmas-ice)';
const NIGHT = 'var(--xmas-night)';
const INK = 'var(--ink-900)';
const ORANGE = 'var(--speaking-500)';

const T_RED = 'var(--tet-red-600)';
const T_RED_DARK = 'var(--tet-red-800)';
const T_LACQUER = 'var(--tet-red-900)';
const T_GOLD = 'var(--tet-gold-500)';
const T_GOLD_LIGHT = 'var(--tet-gold-300)';
const T_GOLD_DARK = 'var(--tet-gold-700)';
const T_PAPER = 'var(--tet-paper)';
const LEAF = 'var(--tet-leaf-600)';
const LEAF_LIGHT = 'var(--tet-leaf-400)';
const BARK = 'var(--tet-bark)';
const DAO = 'var(--tet-dao-500)';

const f = (color) => ({ style: { fill: color } });
const s = (color, width, extra = {}) => ({ style: { stroke: color, strokeWidth: width, fill: 'none', ...extra } });

// --- Avatars -----------------------------------------------------------

const AVATARS = {
  'avatar-snowman': (
    <>
      <rect width="64" height="64" {...f(NIGHT)} />
      <circle cx="12" cy="14" r="1.2" {...f(SNOW)} />
      <circle cx="52" cy="22" r="1" {...f(SNOW)} />
      <circle cx="46" cy="8" r="1.4" {...f(SNOW)} />
      <circle cx="32" cy="64" r="26" {...f(SNOW)} />
      <circle cx="32" cy="36" r="17" {...f(SNOW)} />
      <rect x="19" y="14" width="26" height="4" rx="1" {...f(INK)} />
      <rect x="23" y="2" width="18" height="14" rx="1.5" {...f(INK)} />
      <rect x="23" y="11" width="18" height="3" {...f(RED)} />
      <circle cx="26" cy="33" r="2" {...f(INK)} />
      <circle cx="38" cy="33" r="2" {...f(INK)} />
      <path d="M32 37 L44 40 L32 40.5 Z" {...f(ORANGE)} />
      {[24, 28, 32, 36, 40].map((x, i) => (
        <circle key={x} cx={x} cy={45 - Math.abs(i - 2) * 1.2} r="1.2" {...f(INK)} />
      ))}
      <path d="M14 54 Q32 60 50 54 L50 60 Q32 66 14 60 Z" {...f(RED)} />
    </>
  ),
  'avatar-gingerbread': (
    <>
      <rect width="64" height="64" {...f('var(--xmas-red-fill)')} />
      <circle cx="32" cy="64" r="24" {...f(BROWN)} />
      <circle cx="32" cy="30" r="18" {...f(BROWN)} />
      <path d="M17 28 q3 -3 6 0 q3 3 6 0 q3 -3 6 0 q3 3 6 0 q3 -3 6 0" {...s(SNOW, 1.6, { strokeLinecap: 'round' })} opacity="0.85" transform="translate(0 -12)" />
      <circle cx="25" cy="28" r="2.4" {...f(SNOW)} />
      <circle cx="39" cy="28" r="2.4" {...f(SNOW)} />
      <circle cx="22" cy="35" r="2.4" {...f(RED)} opacity="0.7" />
      <circle cx="42" cy="35" r="2.4" {...f(RED)} opacity="0.7" />
      <path d="M25 37 Q32 43 39 37" {...s(SNOW, 2.2, { strokeLinecap: 'round' })} />
      <circle cx="32" cy="52" r="2.6" {...f(RED)} />
      <circle cx="32" cy="60" r="2.6" {...f(GREEN)} />
      <path d="M22 48 q5 -3 0 -6" {...s(SNOW, 1.5, { strokeLinecap: 'round' })} />
      <path d="M42 48 q-5 -3 0 -6" {...s(SNOW, 1.5, { strokeLinecap: 'round' })} />
    </>
  ),
  'avatar-penguin': (
    <>
      <rect width="64" height="64" {...f(ICE)} />
      <ellipse cx="32" cy="44" rx="24" ry="28" {...f(INK)} />
      <ellipse cx="32" cy="38" rx="16" ry="17" {...f(SNOW)} />
      <circle cx="26" cy="33" r="2.4" {...f(INK)} />
      <circle cx="38" cy="33" r="2.4" {...f(INK)} />
      <circle cx="26.8" cy="32.2" r="0.8" {...f(SNOW)} />
      <circle cx="38.8" cy="32.2" r="0.8" {...f(SNOW)} />
      <path d="M28 38 L36 38 L32 43 Z" {...f(ORANGE)} />
      <path d="M10 52 Q32 60 54 52 L54 59 Q32 67 10 59 Z" {...f(RED)} />
      <rect x="40" y="55" width="7" height="12" rx="2" {...f(RED_DARK)} />
      <path d="M10 52 Q32 60 54 52" {...s(SNOW, 1.2, { strokeDasharray: '2 3' })} />
      <path d="M18 12 Q32 2 46 12 L44 16 Q32 8 20 16 Z" {...f(GREEN)} />
      <circle cx="32" cy="5" r="3.5" {...f(SNOW)} />
    </>
  ),
  'avatar-elf': (
    <>
      <rect width="64" height="64" {...f('var(--xmas-green-fill)')} />
      <path d="M8 34 L18 28 L18 40 Z" {...f(SKIN)} />
      <path d="M56 34 L46 28 L46 40 Z" {...f(SKIN)} />
      <circle cx="32" cy="38" r="15" {...f(SKIN)} />
      <path d="M14 30 Q20 4 48 2 Q40 14 50 30 Z" {...f(GREEN)} />
      <circle cx="49" cy="3" r="4" {...f(GOLD)} />
      <path d="M14 28 Q32 22 50 28 L50 33 Q32 27 14 33 Z" {...f(RED)} />
      <circle cx="26" cy="38" r="2" {...f(INK)} />
      <circle cx="38" cy="38" r="2" {...f(INK)} />
      <circle cx="22" cy="43" r="2.6" {...f(RED)} opacity="0.35" />
      <circle cx="42" cy="43" r="2.6" {...f(RED)} opacity="0.35" />
      <path d="M27 45 Q32 49 37 45" {...s(RED_DARK, 1.8, { strokeLinecap: 'round' })} />
      <path d="M12 64 Q16 52 32 53 Q48 52 52 64 Z" {...f(GREEN_DARK)} />
      <path d="M26 53 L32 60 L38 53" {...f(GOLD)} />
    </>
  ),
  'avatar-reindeer': (
    <>
      <rect width="64" height="64" {...f('var(--gold-100)')} />
      <path d="M20 22 L14 8 M14 8 L8 10 M14 8 L12 2 M17 15 L10 16" {...s(BROWN, 3, { strokeLinecap: 'round' })} />
      <path d="M44 22 L50 8 M50 8 L56 10 M50 8 L52 2 M47 15 L54 16" {...s(BROWN, 3, { strokeLinecap: 'round' })} />
      <ellipse cx="16" cy="28" rx="7" ry="4" transform="rotate(-25 16 28)" {...f(BROWN)} />
      <ellipse cx="48" cy="28" rx="7" ry="4" transform="rotate(25 48 28)" {...f(BROWN)} />
      <ellipse cx="32" cy="38" rx="15" ry="18" {...f(BROWN)} />
      <ellipse cx="32" cy="46" rx="10" ry="8" {...f('var(--gold-100)')} />
      <circle cx="26" cy="33" r="2.4" {...f(INK)} />
      <circle cx="38" cy="33" r="2.4" {...f(INK)} />
      <circle cx="32" cy="42" r="5" {...f(RED)} />
      <circle cx="30.5" cy="40.5" r="1.4" {...f(SNOW)} opacity="0.8" />
      <path d="M28 49 Q32 52 36 49" {...s(INK, 1.6, { strokeLinecap: 'round' })} />
      <path d="M18 58 Q32 64 46 58" {...s(GOLD_DARK, 2)} />
      <circle cx="32" cy="61" r="3" {...f(GOLD)} />
    </>
  ),
  'avatar-santa': (
    <>
      <rect width="64" height="64" {...f('var(--xmas-red-fill)')} />
      <path d="M12 26 Q14 6 36 6 Q50 7 54 22 Q48 16 42 18 Z" {...f(RED)} />
      <circle cx="55" cy="22" r="4.5" {...f(SNOW)} />
      <circle cx="32" cy="34" r="13" {...f(SKIN)} />
      <rect x="11" y="22" width="42" height="8" rx="4" {...f(SNOW)} />
      <path d="M16 36 Q18 62 32 62 Q46 62 48 36 Q44 46 32 46 Q20 46 16 36 Z" {...f(SNOW)} />
      <path d="M24 42 Q28 39 32 42 Q36 39 40 42 Q36 45 32 43 Q28 45 24 42 Z" {...f(SNOW)} />
      <circle cx="27" cy="34" r="1.8" {...f(INK)} />
      <circle cx="37" cy="34" r="1.8" {...f(INK)} />
      <circle cx="32" cy="38.5" r="2.6" {...f(RED)} opacity="0.55" />
      <circle cx="23" cy="38" r="2.4" {...f(RED)} opacity="0.3" />
      <circle cx="41" cy="38" r="2.4" {...f(RED)} opacity="0.3" />
    </>
  ),

  // Tết Đinh Mùi
  'avatar-banh-chung': (
    <>
      <rect width="64" height="64" {...f(T_GOLD_LIGHT)} />
      <rect x="11" y="13" width="42" height="42" rx="5" {...f(LEAF)} />
      <path d="M11 18 A5 5 0 0 1 16 13 H48 A5 5 0 0 1 53 18 L11 50 Z" {...f(LEAF_LIGHT)} opacity="0.55" />
      <path d="M22 13 V55 M42 13 V55 M11 23 H53 M11 47 H53" {...s(T_PAPER, 1.8)} />
      <circle cx="26" cy="33" r="2.6" {...f(INK)} />
      <circle cx="38" cy="33" r="2.6" {...f(INK)} />
      <circle cx="27" cy="32" r="0.9" {...f(SNOW)} />
      <circle cx="39" cy="32" r="0.9" {...f(SNOW)} />
      <circle cx="21.5" cy="38" r="2.8" {...f(DAO)} />
      <circle cx="42.5" cy="38" r="2.8" {...f(DAO)} />
      <path d="M28 38 Q32 43 36 38" {...s(INK, 1.8, { strokeLinecap: 'round' })} />
      <path d="M32 13 C24 3 15 9 24 13 Z M32 13 C40 3 49 9 40 13 Z" {...f(T_RED)} />
      <circle cx="32" cy="13" r="3.2" {...f(T_RED_DARK)} />
    </>
  ),
  'avatar-ao-dai': (
    <>
      <rect width="64" height="64" {...f('var(--tet-dao-300)')} />
      <path d="M17 34 C14 14 50 14 47 34 L49 54 H15 Z" {...f(INK)} />
      <path d="M9 64 C10 52 22 49 32 49 C42 49 54 52 55 64 Z" {...f(T_RED)} />
      <path d="M27 44 H37 V52 Q32 55 27 52 Z" {...f(SKIN)} />
      <path d="M26 49 Q32 54 38 49 V54 Q32 58 26 54 Z" {...f(T_GOLD)} />
      <circle cx="32" cy="34" r="12.5" {...f(SKIN)} />
      <path d="M19.5 33 C20 23 28 21 34 24 C40 24 44 27 44.5 33 C40 31 36 28 34 26 C30 30 25 32 19.5 33 Z" {...f(INK)} />
      <ellipse cx="32" cy="19.5" rx="18" ry="7.5" {...f(T_RED)} />
      <path d="M14.4 18 Q32 27 49.6 18 M15 15.6 Q32 23 49 15.6" {...s(T_GOLD, 1.5)} />
      <ellipse cx="32" cy="15.6" rx="10" ry="3" {...f(T_LACQUER)} />
      <circle cx="27" cy="35" r="1.8" {...f(INK)} />
      <circle cx="37" cy="35" r="1.8" {...f(INK)} />
      <circle cx="23.6" cy="39" r="2.4" {...f(DAO)} opacity="0.7" />
      <circle cx="40.4" cy="39" r="2.4" {...f(DAO)} opacity="0.7" />
      <path d="M29 40.4 Q32 43.4 35 40.4" {...s(T_RED, 1.6, { strokeLinecap: 'round' })} />
      <Blossom kind="mai" x={46} y={27} r={6} />
    </>
  ),
  'avatar-ong-do': (
    <>
      <rect width="64" height="64" {...f(T_RED)} />
      <path d="M6 6 V44 M58 6 V44" {...s(T_GOLD, 1.4, { strokeDasharray: '2 3' })} />
      <path d="M8 64 C9 53 21 50 32 50 C43 50 55 53 56 64 Z" {...f(NIGHT)} />
      <path d="M26 50 L32 58 L38 50 Z" {...f(T_PAPER)} />
      <circle cx="32" cy="33" r="13" {...f(SKIN)} />
      <path d="M17 26 Q32 34 47 26 V20 Q32 8 17 20 Z" {...f(INK)} />
      <path d="M17 24 Q32 31 47 24 M18 20.4 Q32 27 46 20.4 M20 17 Q32 23 44 17" {...s('var(--ink-400)', 1)} />
      <circle cx="26" cy="33.5" r="4" {...s(INK, 1.2)} />
      <circle cx="38" cy="33.5" r="4" {...s(INK, 1.2)} />
      <path d="M30 33.5 H34" {...s(INK, 1.2)} />
      <circle cx="26" cy="33.8" r="1.6" {...f(INK)} />
      <circle cx="38" cy="33.8" r="1.6" {...f(INK)} />
      <path d="M32 40 C27 38 23 40 21 44 C26 44 29 43 32 41.4 C35 43 38 44 43 44 C41 40 37 38 32 40 Z" {...f(SNOW)} />
      <path d="M27 45.6 C28 54 30 58 32 61 C34 58 36 54 37 45.6 Q32 48 27 45.6 Z" {...f(SNOW)} />
      <path d="M50 38 L45 57" {...s(T_GOLD, 2.6, { strokeLinecap: 'round' })} />
      <path d="M50.8 30 C54 34 53 38 50.4 40 L48 39 C47.6 36 48.6 33 50.8 30 Z" {...f(INK)} />
    </>
  ),
  'avatar-ong-tao': (
    <>
      <rect width="64" height="64" {...f(ICE)} />
      <path d="M-2 52 Q6 44 14 52 T30 52 T46 52 T66 52 V64 H-2 Z" {...f('var(--listening-500)')} />
      <path d="M13 64 C14 52 23 49 32 49 C41 49 50 52 51 64 Z" {...f(T_RED)} />
      <rect x="25" y="53" width="14" height="11" {...f(T_GOLD)} />
      <circle cx="32" cy="58.5" r="3" {...f(T_RED_DARK)} />
      <circle cx="32" cy="35" r="13" {...f(SKIN)} />
      <path d="M4 20 C8 15 16 17 20 21 L20 25 C14 27 7 25 4 20 Z M60 20 C56 15 48 17 44 21 L44 25 C50 27 57 25 60 20 Z" {...f(INK)} />
      <path d="M7 20.4 C11 18.6 15 19.6 18 22 M57 20.4 C53 18.6 49 19.6 46 22" {...s(T_GOLD, 1.2)} />
      <path d="M18 28 C17 12 24 5 32 5 C40 5 47 12 46 28 Q32 21 18 28 Z" {...f(INK)} />
      <path d="M18 28 Q32 21 46 28 L46 24 Q32 17 18 24 Z" {...f(T_GOLD)} />
      <circle cx="32" cy="13.5" r="3.4" {...f(T_RED)} stroke="none" />
      <circle cx="27" cy="34" r="1.9" {...f(INK)} />
      <circle cx="37" cy="34" r="1.9" {...f(INK)} />
      <path d="M23.6 30.4 L29 31.6 M40.4 30.4 L35 31.6" {...s(INK, 1.8, { strokeLinecap: 'round' })} />
      <circle cx="23.4" cy="39" r="2.6" {...f(T_RED)} opacity="0.35" />
      <circle cx="40.6" cy="39" r="2.6" {...f(T_RED)} opacity="0.35" />
      <path d="M32 39.4 C28 38 25 41 20 40 C23 45 29 44 32 41.4 C35 44 41 45 44 40 C39 41 36 38 32 39.4 Z" {...f(INK)} />
      <path d="M29 45 Q32 56 35 45 Z" {...f(INK)} />
    </>
  ),
  'avatar-lan': (
    <>
      <rect width="64" height="64" {...f(T_LACQUER)} />
      <path d="M4 40 C0 16 18 4 32 4 C46 4 64 16 60 40 C58 54 46 62 32 62 C18 62 6 54 4 40 Z" {...f(T_RED)} />
      <path d="M4 34 l-3 6 5 0 -2 7 6 -1 M60 34 l3 6 -5 0 2 7 -6 -1" {...s(T_PAPER, 3, { strokeLinejoin: 'round' })} />
      <path d="M32 3 C27 9 27 14 32 18 C37 14 37 9 32 3 Z" {...f(T_GOLD)} />
      <circle cx="32" cy="12" r="2.4" {...f(LEAF)} />
      <path d="M8 26 C10 14 24 14 29 24 C22 21 14 22 8 26 Z M56 26 C54 14 40 14 35 24 C42 21 50 22 56 26 Z" {...f(T_PAPER)} />
      <circle cx="19" cy="31" r="8" {...f(T_GOLD)} />
      <circle cx="45" cy="31" r="8" {...f(T_GOLD)} />
      <circle cx="19" cy="31" r="6" {...f(SNOW)} />
      <circle cx="45" cy="31" r="6" {...f(SNOW)} />
      <circle cx="20.4" cy="32" r="3.2" {...f(INK)} />
      <circle cx="43.6" cy="32" r="3.2" {...f(INK)} />
      <circle cx="21.4" cy="30.8" r="1" {...f(SNOW)} />
      <circle cx="44.6" cy="30.8" r="1" {...f(SNOW)} />
      <ellipse cx="32" cy="38" rx="6.4" ry="4.6" {...f(T_GOLD)} />
      <circle cx="29.6" cy="38.6" r="1.2" {...f(T_LACQUER)} />
      <circle cx="34.4" cy="38.6" r="1.2" {...f(T_LACQUER)} />
      <path d="M13 44 Q32 50 51 44 Q48 58 32 58 Q16 58 13 44 Z" {...f(T_LACQUER)} />
      <path d="M17 46.4 H23 V50 H18.6 Z M25 47.6 H31 V51.4 H25 Z M33 47.6 H39 V51.4 H33 Z M41 46.4 H47 L45.4 50 H41 Z" {...f(SNOW)} />
      <path d="M25 57 Q32 50 39 57 Q32 60 25 57 Z" {...f(DAO)} />
      <path d="M12 43.6 Q32 50 52 43.6" {...s(T_GOLD, 2.2, { strokeLinecap: 'round' })} />
    </>
  ),
  'avatar-de-vang': (
    <>
      <rect width="64" height="64" {...f(T_RED)} />
      <circle cx="32" cy="32" r="27" {...s(T_GOLD, 1.2, { strokeDasharray: '1.5 3.5' })} />
      <path d="M26 20 C22 6 8 6 5 18 C3 27 10 32 15 28 C11 26 11 19 15 17 C19 15 21 20 22 25 Z" {...f(T_GOLD_DARK)} />
      <path d="M38 20 C42 6 56 6 59 18 C61 27 54 32 49 28 C53 26 53 19 49 17 C45 15 43 20 42 25 Z" {...f(T_GOLD_DARK)} />
      <path d="M22 11.4 L20 16 M13 9.8 L14.4 15.6 M6.6 15 L12 18.6 M42 11.4 L44 16 M51 9.8 L49.6 15.6 M57.4 15 L52 18.6" {...s(T_GOLD_LIGHT, 1.2)} />
      <path d="M19 30 C12 28 8 32 8 36 C13 38 18 37 20 34 Z M45 30 C52 28 56 32 56 36 C51 38 46 37 44 34 Z" {...f(T_GOLD)} />
      <path d="M27 50 Q32 64 37 50 Z" {...f(T_GOLD_DARK)} />
      <path d="M18 26 C19 16 45 16 46 26 C47 36 42 52 32 53 C22 52 17 36 18 26 Z" {...f(T_GOLD_LIGHT)} />
      <path d="M25 43 C25 38 39 38 39 43 C39 49 36 53 32 53 C28 53 25 49 25 43 Z" {...f(T_PAPER)} />
      <path d="M23 20 a4.4 4.4 0 0 1 6 -4 a4.6 4.6 0 0 1 7 0 a4.4 4.4 0 0 1 5.4 5 a4 4 0 0 1 -6 3 a5 5 0 0 1 -7 0 a4 4 0 0 1 -5.4 -4 Z" {...f(T_PAPER)} />
      <circle cx="25" cy="32" r="2.8" {...f(INK)} />
      <circle cx="39" cy="32" r="2.8" {...f(INK)} />
      <circle cx="26" cy="31" r="1" {...f(SNOW)} />
      <circle cx="40" cy="31" r="1" {...f(SNOW)} />
      <circle cx="22.6" cy="38" r="2.6" {...f(DAO)} opacity="0.7" />
      <circle cx="41.4" cy="38" r="2.6" {...f(DAO)} opacity="0.7" />
      <path d="M29.6 42 L32 44.4 L34.4 42 Z" {...f(DAO)} />
      <path d="M32 44.4 V46.6 M28.6 47 Q32 49.6 35.4 47" {...s(BARK, 1.4, { strokeLinecap: 'round' })} />
    </>
  ),
};

// --- Frames ------------------------------------------------------------

const ring = (deg, r = 44) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
};

function Flake({ x, y, size = 5 }) {
  return (
    <g transform={`translate(${x} ${y})`} {...s(SNOW, 1.4, { strokeLinecap: 'round' })}>
      {[0, 60, 120].map((d) => (
        <path key={d} d={`M0 ${-size} V${size}`} transform={`rotate(${d})`} />
      ))}
    </g>
  );
}

function Star({ x, y, r = 7, color = GOLD }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const rad = i % 2 ? r * 0.45 : r;
    const a = (i * 36 - 90) * (Math.PI / 180);
    return `${(x + rad * Math.cos(a)).toFixed(2)},${(y + rad * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
  return <polygon points={pts} style={{ fill: color, stroke: GOLD_DARK, strokeWidth: 0.8 }} />;
}

// A ring of `n` things: draw(i) at the top of a circle of radius `r`.
function Around({ n, r = 43, from = 0, children }) {
  return Array.from({ length: n }, (_, i) => (
    <g key={i} transform={`rotate(${from + (i * 360) / n} 50 50) translate(50 ${50 - r})`}>
      {children(i)}
    </g>
  ));
}

// An arc of the circle of radius r around the portrait, clockwise.
function arc(r, from, to) {
  const [x0, y0] = ring(from, r);
  const [x1, y1] = ring(to, r);
  return `M${x0} ${y0} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}

const BURST_COLORS = [T_RED, T_GOLD, 'var(--tet-dao-700)', 'var(--listening-500)'];

const FRAMES = {
  'frame-snowflake': (
    <>
      <circle cx="50" cy="50" r="42" {...s(ICE, 7)} />
      <circle cx="50" cy="50" r="45.5" {...s('var(--listening-500)', 1)} />
      {[0, 60, 120, 180, 240, 300].map((d) => {
        const [x, y] = ring(d, 42);
        return (
          <g key={d}>
            <circle cx={x} cy={y} r="6.5" {...f('var(--listening-500)')} />
            <Flake x={x} y={y} size={4.5} />
          </g>
        );
      })}
    </>
  ),
  'frame-candy-cane': (
    <>
      <circle cx="50" cy="50" r="43" {...s(SNOW, 8)} />
      <circle cx="50" cy="50" r="43" {...s(RED, 8, { strokeDasharray: '7 7' })} />
      <circle cx="50" cy="50" r="47.5" {...s(RED_DARK, 1)} />
      <circle cx="50" cy="50" r="38.5" {...s(RED_DARK, 1)} />
    </>
  ),
  'frame-ribbon': (
    <>
      <circle cx="50" cy="50" r="43" {...s(RED, 7)} />
      <circle cx="50" cy="50" r="43" {...s(GOLD, 1.5, { strokeDasharray: '1 4', strokeLinecap: 'round' })} />
      <path d="M50 8 C40 -6 22 0 30 8 C34 12 44 11 50 8 Z" {...f(GOLD)} />
      <path d="M50 8 C60 -6 78 0 70 8 C66 12 56 11 50 8 Z" {...f(GOLD_DARK)} />
      <path d="M47 9 L40 24 L46 21 L49 26 Z" {...f(GOLD)} />
      <path d="M53 9 L60 24 L54 21 L51 26 Z" {...f(GOLD_DARK)} />
      <circle cx="50" cy="8" r="4.5" {...f(GOLD_DARK)} />
    </>
  ),
  'frame-wreath': (
    <>
      <circle cx="50" cy="50" r="43" {...s(GREEN_DARK, 6)} />
      {Array.from({ length: 28 }, (_, i) => {
        const d = (i * 360) / 28;
        const [x, y] = ring(d, 43 + (i % 2 ? 3 : -3));
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx="6"
            ry="3"
            transform={`rotate(${d + (i % 2 ? 35 : -35)} ${x} ${y})`}
            {...f(i % 3 ? GREEN : GREEN_DARK)}
          />
        );
      })}
      {[20, 75, 130, 230, 285, 340].map((d) => {
        const [x, y] = ring(d, 44);
        return <circle key={d} cx={x} cy={y} r="2.6" {...f(RED)} />;
      })}
      <path d="M50 92 C40 104 30 96 38 90 Z" {...f(RED)} />
      <path d="M50 92 C60 104 70 96 62 90 Z" {...f(RED_DARK)} />
      <circle cx="50" cy="91" r="4" {...f(RED)} />
    </>
  ),
  'frame-lights': (
    <>
      <circle cx="50" cy="50" r="42" {...s(GREEN_DARK, 2.5)} />
      {Array.from({ length: 12 }, (_, i) => {
        const d = (i * 360) / 12;
        const [x, y] = ring(d, 44);
        const colors = [RED, GOLD, GREEN, 'var(--listening-500)'];
        return (
          <g key={i} transform={`rotate(${d} ${x} ${y})`}>
            <rect x={x - 2} y={y - 6} width="4" height="3" rx="0.6" {...f(GREEN_DARK)} />
            <ellipse
              className="shop-frame-bulb"
              cx={x}
              cy={y}
              rx="3.6"
              ry="5"
              style={{ fill: colors[i % 4], animationDelay: `${(i % 4) * 0.35}s` }}
            />
          </g>
        );
      })}
    </>
  ),
  'frame-golden-star': (
    <>
      <defs>
        <linearGradient id="shop-gold-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--xmas-gold-500)" />
          <stop offset="0.5" stopColor="var(--gold-100)" />
          <stop offset="1" stopColor="var(--gold-600)" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="43" style={{ stroke: 'url(#shop-gold-ring)', strokeWidth: 7, fill: 'none' }} />
      <circle cx="50" cy="50" r="47" {...s(GOLD_DARK, 1)} />
      <Star x={50} y={6} r={10} />
      {[60, 130, 230, 300].map((d) => {
        const [x, y] = ring(d, 43);
        return <Star key={d} x={x} y={y} r={4.5} color={SNOW} />;
      })}
    </>
  ),

  // Tết Đinh Mùi
  'frame-li-xi': (
    <>
      <circle cx="50" cy="50" r="43" {...s(T_RED, 9)} />
      <circle cx="50" cy="50" r="47.5" {...s(T_GOLD, 1.4)} />
      <circle cx="50" cy="50" r="38.5" {...s(T_GOLD, 1.4)} />
      <Around n={24} r={43} from={7.5}>{() => <circle r="0.9" {...f(T_GOLD_LIGHT)} />}</Around>
      <Around n={4} r={43} from={45}>
        {() => (
          <>
            <rect x="-6.5" y="-9" width="13" height="18" rx="1.6" {...f(T_RED)} stroke="none" />
            <rect x="-6.5" y="-9" width="13" height="18" rx="1.6" {...s(T_GOLD, 1)} />
            <path d="M-6.5 -5 Q0 1 6.5 -5" {...s(T_GOLD, 1)} />
            <circle cy="3" r="3.4" {...f(T_GOLD)} />
            <rect x="-1.2" y="1.8" width="2.4" height="2.4" {...f(T_RED_DARK)} />
          </>
        )}
      </Around>
    </>
  ),
  'frame-hoa-mai': (
    <>
      <circle cx="50" cy="50" r="42" {...s(BARK, 4)} />
      <circle cx="50" cy="50" r="41" {...s('var(--tet-bark-light)', 1, { strokeDasharray: '9 6' })} />
      <Around n={18} r={43} from={6}>
        {(i) => <path d="M0 0 C-3.4 -3 -3 -8 0 -11 C3 -8 3.4 -3 0 0 Z" transform={`rotate(${i % 2 ? 55 : -50})`} {...f(i % 3 ? LEAF : LEAF_LIGHT)} />}
      </Around>
      <Around n={9} r={43}>{(i) => <Blossom kind="mai" r={i % 3 ? 6.4 : 10} turn={i * 17} />}</Around>
    </>
  ),
  'frame-hoa-dao': (
    <>
      <path d={arc(42, 25, 335)} {...s(BARK, 4.4, { strokeLinecap: 'round' })} />
      <path d="M71 13 C78 6 84 8 90 3 M22 20 C14 16 12 10 5 10 M12 70 C4 72 4 80 -1 84 M88 68 C96 70 97 77 102 79" {...s(BARK, 2.4, { strokeLinecap: 'round' })} />
      <Around n={12} r={43} from={33}>
        {(i) => <path d="M0 0 C-2.6 -3 -2.4 -8 0 -11 C2.4 -8 2.6 -3 0 0 Z" transform={`rotate(${i % 2 ? 60 : -45})`} {...f(LEAF)} />}
      </Around>
      <Around n={11} r={43} from={32}>{(i) => <Blossom kind="dao" r={[9.5, 6, 7.5][i % 3]} turn={i * 23} />}</Around>
      {[[90, 3], [5, 10], [-1, 84], [102, 79]].map(([x, y], i) => (
        <Blossom key={i} kind="dao" x={x} y={y} r={4.6} turn={i * 31} />
      ))}
    </>
  ),
  'frame-day-phao': (
    <>
      <circle cx="50" cy="50" r="42" {...s(T_GOLD_DARK, 1.6)} />
      <Around n={26} r={43}>
        {(i) => (
          <g transform="rotate(24)">
            <rect x="-3.4" y="-6.6" width="6.8" height="13.2" rx="1.4" {...f(i % 2 ? T_RED : T_RED_DARK)} />
            <rect x="-3.4" y="-6.6" width="6.8" height="2.4" rx="0.8" {...f(T_GOLD)} />
            <rect x="-3.4" y="3.4" width="6.8" height="1.4" {...f(T_GOLD)} />
          </g>
        )}
      </Around>
      <g transform="translate(50 6)">
        <path d="M0 -10 L11 0 L0 10 L-11 0 Z" {...f(T_GOLD)} />
        <path d="M0 -6.6 L7.2 0 L0 6.6 L-7.2 0 Z" {...f(T_RED)} />
        <circle r="2" {...f(T_GOLD_LIGHT)} />
      </g>
      <g transform="translate(50 95)">
        {[0, 45, 90, 135].map((d) => (
          <path key={d} className="shop-frame-bulb" d="M0 -11 L1.8 0 L0 11 L-1.8 0 Z" transform={`rotate(${d})`} {...f(T_GOLD)} />
        ))}
        <circle r="3" {...f(T_PAPER)} />
      </g>
    </>
  ),
  'frame-den-long': (
    <>
      <circle cx="50" cy="50" r="42" {...s(T_LACQUER, 6)} />
      <circle cx="50" cy="50" r="45" {...s(T_GOLD, 1.2)} />
      <circle cx="50" cy="50" r="39" {...s(T_GOLD, 1.2)} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((d, i) => {
        const [x, y] = ring(d, 42);
        const big = i % 2 === 0;
        return (
          <g key={d} transform={`translate(${x} ${y - 2}) scale(${big ? 1 : 0.72})`}>
            <circle r="13" className="shop-frame-bulb" style={{ fill: 'var(--tet-glow)', animationDelay: `${(i % 4) * 0.4}s` }} />
            <path d="M-1.8 10 V16 M0 10 V18 M1.8 10 V16" {...s(T_RED, 1)} />
            <ellipse rx="9.5" ry="7.6" {...f(T_RED)} />
            <ellipse rx="4.6" ry="7.6" {...s(T_GOLD, 0.8)} />
            <path d="M0 -7.6 V7.6" {...s(T_GOLD, 0.8)} />
            <rect x="-4" y="-9.6" width="8" height="2.6" rx="0.8" {...f(T_GOLD)} />
            <rect x="-4" y="7" width="8" height="2.6" rx="0.8" {...f(T_GOLD)} />
          </g>
        );
      })}
    </>
  ),
  'frame-trong-dong': (
    <>
      <circle cx="50" cy="50" r="43" {...s(T_GOLD_DARK, 12)} />
      <circle cx="50" cy="50" r="48.6" {...s(T_GOLD_LIGHT, 1)} />
      <circle cx="50" cy="50" r="37.4" {...s(T_GOLD_LIGHT, 1)} />
      <g className="shop-frame-spin">
        <Around n={48} r={48}>{() => <path d="M-1.8 2.6 L0 0 L1.8 2.6 Z" {...f(T_GOLD_LIGHT)} />}</Around>
        <Around n={36} r={39.6}>{() => <circle r="0.8" {...f(T_GOLD_LIGHT)} />}</Around>
        <Around n={10} r={43}>
          {() => (
            <path
              d="M-15 0 L-5 -1.8 C-3 -4 0 -4.4 3 -3 L9 -9 L8 -2 C12 -1.6 15 -1 19 2 L9 1.6 L13 7 L4 2.6 C0 3.6 -3 2.4 -5 0.6 Z"
              transform="scale(0.56)"
              {...f(T_PAPER)}
            />
          )}
        </Around>
      </g>
    </>
  ),
  'frame-phao-hoa': (
    <>
      <circle cx="50" cy="50" r="41" {...s(NIGHT, 7)} />
      <circle cx="50" cy="50" r="44.6" {...s(T_GOLD, 1.2)} />
      <circle cx="50" cy="50" r="37.4" {...s(T_GOLD, 1.2)} />
      <Around n={8} r={43} from={0}>
        {(i) => (
          <g className="shop-frame-bulb" style={{ animationDelay: `${(i % 4) * 0.4}s` }}>
            {Array.from({ length: 12 }, (_, k) => {
              const len = i % 2 ? 8 : 13;
              return (
                <g key={k} transform={`rotate(${k * 30})`}>
                  <path d={`M0 -2.5 V${-len}`} {...s(BURST_COLORS[(i + (k % 2)) % 4], 1.3, { strokeLinecap: 'round' })} />
                  <circle cy={-len - 1.4} r="1" {...f(T_GOLD)} />
                </g>
              );
            })}
            <circle r="1.8" {...f(T_PAPER)} />
          </g>
        )}
      </Around>
    </>
  ),
  'frame-rong-vang': (
    <>
      {/* the body, tail (upper left) round to neck (upper right) */}
      <path d={arc(43, 38, 330)} {...s(T_GOLD_DARK, 12, { strokeLinecap: 'round' })} />
      <path d={arc(43, 38, 330)} {...s(T_GOLD, 9.4, { strokeLinecap: 'round' })} />
      <path d={arc(44.6, 44, 326)} {...s(T_GOLD_LIGHT, 5, { strokeDasharray: '2.4 2.2' })} />
      <path d={arc(39.6, 44, 320)} {...s(T_RED, 1.8, { strokeDasharray: '3 2' })} />
      <Around n={26} r={48} from={52}>
        {(i) => (i < 20 ? <path d="M-3 1.6 L1.6 -4.6 L3 1.6 Z" {...f(T_RED)} /> : null)}
      </Around>
      <g transform="translate(28.5 12.8) rotate(-28)">
        <path d="M-4 5 C2 2 4 -2 14 -9 C11 -2 15 -1 20 -1 C13 2 13 5 8 7 C4 8 0 8 -4 5 Z" {...f(T_RED)} />
      </g>
      {/* the head, turned back to the pearl at the top */}
      <g transform="translate(76 17) rotate(24)">
        <path d="M8 -5 C18 -12 20 -4 26 -8 C24 0 18 2 24 6 C17 7 14 6 9 9 Z" {...f(T_RED)} />
        <path d="M2 -8 C6 -18 14 -18 19 -20 C17 -13 12 -12 8 -5 Z" {...f(T_PAPER)} />
        <path d="M-15 -1 C-14 -7 -6 -6 -3 -9 C3 -12 11 -8 12 0 C12 8 4 11 -3 9 L-13 9 C-10 7 -8 5 -7 3 L-15 3 Z" {...f(T_GOLD)} />
        <path d="M-15 -1 C-14 -7 -6 -6 -3 -9 C3 -12 11 -8 12 0 C12 8 4 11 -3 9 L-13 9 C-10 7 -8 5 -7 3 L-15 3 Z" {...s(T_GOLD_DARK, 1)} />
        <circle cx="0" cy="-3" r="2.8" {...f(SNOW)} />
        <circle cx="-0.6" cy="-3" r="1.4" {...f(INK)} />
        <path d="M-13 3 l1.4 2.6 1.4 -2.6 M-9 9 l1 -2.4 1 2.4" {...f(SNOW)} />
        <path d="M-13 -3 C-19 -6 -20 -12 -25 -11 M-12 7 C-17 10 -18 14 -23 13" {...s(T_RED, 1.4, { strokeLinecap: 'round' })} />
      </g>
      <g transform="translate(47 4)">
        <circle r="8.5" className="shop-frame-bulb" style={{ fill: 'var(--tet-glow)' }} />
        <circle r="4.8" {...f(T_RED)} />
        <circle r="4.8" {...s(T_GOLD_LIGHT, 1)} />
        <circle cx="-1.4" cy="-1.6" r="1.3" {...f(SNOW)} />
      </g>
    </>
  ),
};

// AvatarArt draws a shop avatar filling its box (clipped to a circle by
// the caller). Unknown IDs draw nothing.
export function AvatarArt({ id }) {
  const art = AVATARS[id];
  if (!art) return null;
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true" style={{ display: 'block' }}>
      {art}
    </svg>
  );
}

// FrameArt draws a frame over a box whose centre circle (radius 36 of 100)
// holds the portrait.
export function FrameArt({ id }) {
  const art = FRAMES[id];
  if (!art) return null;
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
      {art}
    </svg>
  );
}
