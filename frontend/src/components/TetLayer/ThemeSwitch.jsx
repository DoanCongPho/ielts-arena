import { useTetTheme } from '../../lib/seasonalTheme';
import { DaoFlower, MaiFlower } from './art';
import './ThemeSwitch.css';

// ThemeSwitch is the Tết theme's on/off switch, styled like a
// dark/light-mode toggle and pinned to the top-right corner so it's easy
// to find. It works in or out of season (lib/seasonalTheme.js).
export default function ThemeSwitch() {
  const { active, setEnabled } = useTetTheme();
  const label = active ? 'Tắt giao diện Tết' : 'Bật giao diện Tết';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={label}
      title={label}
      className={`theme-switch ${active ? 'theme-switch-on' : ''}`}
      onClick={() => setEnabled(!active)}
    >
      <span className="theme-switch-track" aria-hidden="true">
        <span className="theme-switch-flower theme-switch-flower-a">
          <MaiFlower size={13} />
        </span>
        <span className="theme-switch-flower theme-switch-flower-b">
          <MaiFlower size={10} />
        </span>
        <span className="theme-switch-knob">
          {active ? <DaoFlower size={24} /> : <span className="theme-switch-sun" />}
        </span>
      </span>
      <span className="theme-switch-text">{active ? 'Tết' : 'Thường'}</span>
    </button>
  );
}
