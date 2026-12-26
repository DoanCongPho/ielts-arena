import { useSyncExternalStore } from 'react';

// The Tết theme shows from `from` until the end of rằm tháng Giêng (the
// 15th of the first lunar month), which closes the Tết season. The lunar
// calendar moves it every year, so the dates are written out — update them
// (and inSeason in internal/feature/shop/catalog.go) for the next Tết.
// A learner can switch the theme on or off at any time with the toggle in
// the corner; that choice is kept in localStorage and wins over the
// calendar. `?theme=tet` in the URL previews it for the rest of the
// browser tab's session.
export const TET = {
  yearName: 'Đinh Mùi',
  year: 2027,
  from: '2026-12-26',
  firstDay: '2027-02-06', // mùng 1
  until: '2027-02-20', // rằm tháng Giêng
};

// The câu đối hung on the pages: "Spring comes: the flowering brush opens wisdom / Tết returns: lamp and
// books bloom into honours" — both lines match word for word and tone for
// tone, as câu đối must.
export const COUPLET = ['Xuân đến bút hoa khai trí tuệ', 'Tết về đèn sách nở công danh'];

const PREF_KEY = 'ielts.theme.tet'; // 'on' | 'off'; unset = follow the season
const PREVIEW_KEY = 'ielts.theme.preview';
const CHANGE_EVENT = 'seasonal-theme:change';

// The calendar day in Vietnam, as 'YYYY-MM-DD' (en-CA writes dates so).
const vietnamDay = (date) => date.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

export function isTetSeason(date = new Date()) {
  const day = vietnamDay(date);
  return day >= TET.from && day <= TET.until;
}

// Days until mùng 1: positive before it, 0 on the day, negative after.
export function daysToTet(date = new Date()) {
  return Math.round((Date.parse(TET.firstDay) - Date.parse(vietnamDay(date))) / 86_400_000);
}

function readPreview() {
  try {
    const param = new URLSearchParams(window.location.search).get('theme');
    if (param === 'tet') sessionStorage.setItem(PREVIEW_KEY, 'tet');
    if (param === 'none') sessionStorage.removeItem(PREVIEW_KEY);
    return sessionStorage.getItem(PREVIEW_KEY) === 'tet';
  } catch {
    return false;
  }
}

function readPref() {
  try {
    return localStorage.getItem(PREF_KEY);
  } catch {
    return null;
  }
}

// '1' when the theme shows: the learner's own choice if they made one,
// otherwise the season (or a URL preview).
function snapshot() {
  const pref = readPref();
  if (pref === 'on') return '1';
  if (pref === 'off') return '0';
  return isTetSeason() || readPreview() ? '1' : '0';
}

function subscribe(onChange) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function setTetEnabled(enabled) {
  try {
    localStorage.setItem(PREF_KEY, enabled ? 'on' : 'off');
  } catch {
    // Storage blocked: the toggle just won't stick across reloads.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

// useTetTheme reports whether the theme is showing (`active`) and lets the
// learner switch it (`setEnabled`), in or out of season.
export function useTetTheme() {
  const active = useSyncExternalStore(subscribe, snapshot, () => '0') === '1';
  return { active, setEnabled: setTetEnabled };
}
