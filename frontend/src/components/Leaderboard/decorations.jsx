// Drawings for the leaderboard's lacquer board: the tiled roof over it, the
// swag of blossoms and lanterns across its top, and the podium medals.
// Colors come from the theme tokens via inline styles.

import { Blossom } from '../TetLayer/art';

const RED = 'var(--tet-red-600)';
const RED_DARK = 'var(--tet-red-800)';
const GREEN = 'var(--tet-leaf-600)';
const GREEN_DARK = 'var(--tet-leaf-800)';
const GOLD = 'var(--tet-gold-500)';
const GOLD_DARK = 'var(--tet-gold-700)';
const SHINE = 'var(--surface-0)';

// A point on the quadratic curve p0 -> p2 bent towards p1, at t in [0, 1].
function quad([x0, y0], [x1, y1], [x2, y2], t) {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
}

// Two swags of silk meeting under a knot in the middle, strung with
// peach and apricot blossoms, each with lanterns hanging off it.
const SWAGS = [
  [[0, 14], [250, 104], [500, 18]],
  [[500, 18], [750, 104], [1000, 14]],
];

export function BlossomSwag({ className = '' }) {
  const path = SWAGS.map(([a, b, c], i) => `${i === 0 ? `M${a[0]} ${a[1]}` : ''} Q${b[0]} ${b[1]} ${c[0]} ${c[1]}`).join(' ');
  const lanterns = SWAGS.flatMap((swag) =>
    [0.22, 0.5, 0.78].map((t, i) => {
      const [x, y] = quad(...swag, t);
      return { x, y, drop: i === 1 ? 30 : 18, scale: i === 1 ? 1.15 : 0.9 };
    }),
  );
  const flowers = SWAGS.flatMap((swag) => Array.from({ length: 15 }, (_, i) => quad(...swag, (i + 0.5) / 15)));

  return (
    <svg className={`lb-garland ${className}`.trim()} viewBox="0 0 1000 150" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
      {lanterns.map((l, i) => (
        <g key={i} className="lb-garland-lantern" style={{ transformOrigin: `${l.x}px ${l.y}px`, animationDelay: `${i * -0.6}s` }}>
          <path d={`M${l.x} ${l.y} v${l.drop}`} style={{ stroke: GOLD_DARK, strokeWidth: 1.5 }} />
          <g transform={`translate(${l.x} ${l.y + l.drop + 14}) scale(${l.scale})`}>
            <path d="M-3 14 V30 M0 14 V34 M3 14 V30" style={{ stroke: RED, strokeWidth: 1.8 }} />
            <ellipse rx="18" ry="13" style={{ fill: RED }} />
            <ellipse rx="10" ry="13" style={{ stroke: GOLD, strokeWidth: 1, fill: 'none' }} />
            <path d="M0 -13 V13" style={{ stroke: GOLD, strokeWidth: 1 }} />
            <rect x="-7" y="-16" width="14" height="4.5" rx="1.5" style={{ fill: GOLD }} />
            <rect x="-7" y="11.5" width="14" height="4.5" rx="1.5" style={{ fill: GOLD }} />
          </g>
        </g>
      ))}
      <path d={path} style={{ stroke: RED_DARK, strokeWidth: 15, fill: 'none', strokeLinecap: 'round' }} />
      <path d={path} style={{ stroke: RED, strokeWidth: 10, fill: 'none', strokeLinecap: 'round' }} />
      <path d={path} style={{ stroke: GOLD, strokeWidth: 1.6, fill: 'none', strokeDasharray: '7 5' }} />
      {flowers.map(([x, y], i) => (
        <Blossom key={i} kind={i % 2 ? 'mai' : 'dao'} x={x} y={y + (i % 2 ? 5 : -4)} r={i % 3 ? 11 : 15} turn={i * 29} />
      ))}
      {/* The silk knot where the swags meet. */}
      <g transform="translate(500 22)">
        <path d="M0 0 C-30 -26 -62 -8 -44 10 C-34 20 -14 12 0 0 Z" style={{ fill: RED }} />
        <path d="M0 0 C30 -26 62 -8 44 10 C34 20 14 12 0 0 Z" style={{ fill: RED_DARK }} />
        <path d="M-4 4 L-22 48 L-12 42 L-6 54 Z" style={{ fill: RED }} />
        <path d="M4 4 L22 48 L12 42 L6 54 Z" style={{ fill: RED_DARK }} />
        <Blossom kind="mai" r={15} />
      </g>
    </svg>
  );
}

// TempleRoof is the tiled roof of a village đình over the board: ridge,
// rows of fish-scale tiles, and eaves curling up at both ends.
export function TempleRoof({ className = '' }) {
  const body = 'M150 26 H850 C880 62 930 84 1000 78 C994 98 976 112 950 114 H50 C24 112 6 98 0 78 C70 84 120 62 150 26 Z';
  return (
    <svg className={`lb-roof ${className}`.trim()} viewBox="0 0 1000 120" aria-hidden="true">
      <defs>
        <pattern id="lb-tiles" width="26" height="22" patternUnits="userSpaceOnUse">
          <rect width="26" height="22" style={{ fill: 'var(--wood-900)' }} />
          {[[13, 0], [0, 11], [26, 11]].map(([x, y]) => (
            <path key={x} d={`M${x - 13} ${y - 2} a13 13 0 0 0 26 0 Z`} style={{ fill: 'var(--speaking-600)', stroke: 'var(--wood-900)', strokeWidth: 1.6 }} />
          ))}
          <path d="M0 20 a13 13 0 0 0 26 0 Z" style={{ fill: 'var(--speaking-600)', stroke: 'var(--wood-900)', strokeWidth: 1.6 }} />
        </pattern>
      </defs>
      <path d={body} style={{ fill: 'url(#lb-tiles)' }} />
      <path d="M0 78 C70 84 120 62 150 26 M1000 78 C930 84 880 62 850 26" style={{ stroke: GOLD, strokeWidth: 6, fill: 'none', strokeLinecap: 'round' }} />
      <path d="M0 78 C6 98 24 112 50 114 H950 C976 112 994 98 1000 78" style={{ stroke: GOLD, strokeWidth: 5, fill: 'none', strokeLinecap: 'round' }} />
      <rect x="138" y="16" width="724" height="14" rx="5" style={{ fill: RED_DARK, stroke: GOLD, strokeWidth: 2 }} />
      {/* finials curling up at the ridge ends, the sun between them */}
      <path d="M150 22 C128 20 122 0 140 -4 C134 6 146 10 160 16 Z M850 22 C872 20 878 0 860 -4 C866 6 854 10 840 16 Z" style={{ fill: GOLD }} />
      <path d="M452 16 C444 4 456 -6 466 2 C470 -10 484 -10 488 -2 H512 C516 -10 530 -10 534 2 C544 -6 556 4 548 16 Z" style={{ fill: GOLD }} />
      <circle cx="500" cy="-4" r="15" style={{ fill: RED, stroke: GOLD, strokeWidth: 3 }} />
    </svg>
  );
}

const MEDAL = {
  1: { fill: GOLD, rim: GOLD_DARK, ribbon: [RED, RED_DARK] },
  2: { fill: 'var(--medal-silver)', rim: 'var(--ink-400)', ribbon: ['var(--listening-500)', 'var(--listening-600)'] },
  3: { fill: 'var(--medal-bronze)', rim: 'var(--wood-700)', ribbon: [GREEN, GREEN_DARK] },
};

// Medal for the podium's top three.
export function Medal({ rank, size = 44 }) {
  const m = MEDAL[rank];
  if (!m) return null;
  return (
    <svg className="lb-medal" width={size} height={size * 1.3} viewBox="0 0 40 52" aria-hidden="true">
      <path d="M8 0 H18 L24 20 H14 Z" style={{ fill: m.ribbon[0] }} />
      <path d="M32 0 H22 L16 20 H26 Z" style={{ fill: m.ribbon[1] }} />
      <circle cx="20" cy="34" r="16" style={{ fill: m.rim }} />
      <circle cx="20" cy="34" r="13" style={{ fill: m.fill }} />
      <text x="20" y="39.5" textAnchor="middle" style={{ fill: m.rim, fontSize: 15, fontWeight: 800, fontFamily: 'var(--font-display)' }}>
        {rank}
      </text>
      <ellipse cx="14" cy="28" rx="4" ry="2.4" transform="rotate(-30 14 28)" style={{ fill: SHINE, opacity: 0.5 }} />
    </svg>
  );
}

// Star for the top of the champion's portrait.
export function TopStar({ size = 34 }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 7 : 16;
    const a = ((i * 36 - 90) * Math.PI) / 180;
    return `${(18 + r * Math.cos(a)).toFixed(2)},${(18 + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
  return (
    <svg className="lb-top-star" width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <polygon points={pts} style={{ fill: GOLD, stroke: GOLD_DARK, strokeWidth: 1.5, strokeLinejoin: 'round' }} />
    </svg>
  );
}
