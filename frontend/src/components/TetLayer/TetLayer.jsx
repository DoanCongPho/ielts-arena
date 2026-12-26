import { useEffect } from 'react';
import { COUPLET, TET, daysToTet, useTetTheme } from '../../lib/seasonalTheme';
import {
  BanhChung,
  BlossomBranch,
  BronzeDrum,
  CayNeu,
  Couplet,
  Firecrackers,
  FruitTray,
  Goat,
  Lantern,
  LiXi,
  Watermelon,
} from './art';
import Fireworks from './Fireworks';
import ThemeSwitch from './ThemeSwitch';
import './TetLayer.css';

// Spread deterministically (golden-ratio steps) so the petals look random
// but don't jump around between renders.
const PETALS = Array.from({ length: 26 }, (_, i) => ({
  left: `${(((i * 0.618034) % 1) * 100).toFixed(2)}%`,
  size: 9 + ((i * 7) % 8),
  duration: 13 + ((i * 5) % 11),
  delay: -((i * 3.7) % 24),
  drift: `${((i % 5) - 2) * 34 + 20}px`,
  kind: i % 5 < 3 ? 'dao' : 'mai',
}));

// Sets data-theme on <html> while the calling component is mounted and the
// theme is on; reports whether it's on.
function useTetOnPage() {
  const { active } = useTetTheme();

  useEffect(() => {
    if (!active) return undefined;
    const root = document.documentElement;
    root.dataset.theme = 'tet';
    return () => {
      delete root.dataset.theme;
    };
  }, [active]);

  return active;
}

// TetLayer switches the Tết theme on for the pages it's mounted on and
// lets peach and apricot petals drift over them. Its on/off switch
// (ThemeSwitch) is shown on those same pages, on or off.
export default function TetLayer() {
  const active = useTetOnPage();

  if (!active) return <ThemeSwitch />;

  return (
    <>
      <ThemeSwitch />
      <div className="tet-petals" aria-hidden="true">
        {PETALS.map((p, i) => (
          <span
            key={i}
            className={`tet-petal tet-petal-${p.kind}`}
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              '--petal-drift': p.drift,
            }}
          />
        ))}
      </div>
    </>
  );
}

// TetScenery is New Year's Eve behind the roomy pages (dashboard,
// sign-in): a lacquer-red night with a bronze drum for a moon, fireworks,
// peach and apricot boughs, lanterns, and the Tết spread along the bottom.
// Decoration only.
export function TetScenery() {
  const { active } = useTetTheme();
  if (!active) return null;
  return (
    <div className="tet-scenery" aria-hidden="true">
      <BronzeDrum className="tet-scenery-drum" />
      <Fireworks />
      <BlossomBranch kind="dao" className="tet-scenery-dao" />
      <BlossomBranch kind="mai" className="tet-scenery-mai" />
      <div className="tet-scenery-lanterns tet-scenery-lanterns-left">
        <Lantern word="Phúc" size={74} />
        <Lantern word="Lộc" size={58} />
      </div>
      <div className="tet-scenery-lanterns tet-scenery-lanterns-right">
        <Lantern word="An" size={58} />
        <Lantern word="Xuân" size={74} />
      </div>
      <Couplet words={COUPLET[0]} className="tet-scenery-couplet-left" />
      <Couplet words={COUPLET[1]} className="tet-scenery-couplet-right" />
      <CloudBand className="tet-clouds-back" />
      <div className="tet-scenery-side tet-scenery-left">
        <CayNeu size={150} />
        <FruitTray size={132} />
        <BanhChung size={76} />
        <Watermelon size={64} />
      </div>
      <div className="tet-scenery-side tet-scenery-right">
        <LiXi size={56} />
        <BanhChung size={64} />
        <Goat size={196} />
        <Firecrackers size={46} pairs={9} />
      </div>
      <CloudBand className="tet-clouds-front" />
    </div>
  );
}

// TetAttemptBackdrop is the theme for pages where someone is taking or
// reviewing a test: the lacquer red, a bough at each top corner and the
// waves along the bottom, behind the panels. Nothing on it moves, so
// nothing pulls the eye off the text.
export function TetAttemptBackdrop() {
  const active = useTetOnPage();
  if (!active) return null;
  return (
    <div className="tet-attempt-backdrop" aria-hidden="true">
      <BronzeDrum className="tet-attempt-drum" />
      <BlossomBranch kind="dao" className="tet-attempt-dao" />
      <BlossomBranch kind="mai" className="tet-attempt-mai" />
      <CloudBand className="tet-clouds-attempt" />
    </div>
  );
}

// CloudBand is a row of the scalloped "wave" pattern of Vietnamese robes
// and temple beams: rings of concentric arcs, each row half a step along.
function CloudBand({ className }) {
  const id = `tet-wave-${className}`;
  return (
    <svg className={`tet-clouds ${className}`} width="100%" height="100%">
      <defs>
        <pattern id={id} width="80" height="40" patternUnits="userSpaceOnUse">
          {[[0, 40], [80, 40], [40, 60], [0, 80], [80, 80]].map(([x, y], i) => (
            <g key={i}>
              {[40, 30, 20, 10].map((r, k) => (
                <circle key={r} cx={x} cy={y} r={r} className={k % 2 ? 'tet-wave-b' : 'tet-wave-a'} />
              ))}
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

// TetCountdown counts the days to mùng 1, then wishes a happy new year.
export function TetCountdown() {
  const { active } = useTetTheme();
  const days = daysToTet();
  if (!active || -days > 14) return null;
  return (
    <div className="tet-countdown">
      {days > 0 ? (
        <>
          <span className="tet-countdown-label">Còn</span>
          {String(days).split('').map((d, i) => (
            <span key={i} className="tet-countdown-digit">{d}</span>
          ))}
          <span className="tet-countdown-label">
            ngày đến Tết {TET.yearName} {TET.year}
          </span>
        </>
      ) : (
        <span className="tet-countdown-label">
          {-days < 10 ? `Mùng ${1 - days} Tết ${TET.yearName}` : `${1 - days} tháng Giêng ${TET.yearName}`}
        </span>
      )}
    </div>
  );
}
