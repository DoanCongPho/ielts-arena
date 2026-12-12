import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { deleteMusic, deleteSharedMusic, uploadMusic } from '../../lib/api';
import { isAdmin } from '../../lib/auth';
import { useCarolPlayer } from '../../lib/carolPlayer';
import { isQuietRoute } from '../../lib/quietRoutes';
import './MusicPlayer.css';

const signedIn = () => !!localStorage.getItem('access_token');
const ACCEPT = '.mp3,.m4a,.aac,.ogg,.oga,.opus,.wav,.webm,.flac,audio/*';
const mb = (bytes) => `${(bytes / (1 << 20)).toFixed(1)} MB`;

// MusicPlayer is the corner remote for the music box (lib/carolPlayer.js):
// on/off, previous/next and volume, plus a panel listing the shared tracks
// everyone hears (with their source and licence; admins upload and remove
// them there) and "Nhạc của tôi", where a learner uploads their own songs
// (kept private to them) to play after those.
// It hides, and the music pauses, on pages that must stay quiet.
export default function MusicPlayer() {
  const player = useCarolPlayer();
  const { pathname } = useLocation();
  const quiet = isQuietRoute(pathname);
  const { setBlocked, refresh, on, libraryLoaded } = player;
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    setBlocked(quiet);
  }, [quiet, setBlocked]);

  // The uploads are fetched once the player is in use (on, or the panel
  // opened) and someone is signed in, not on every page load.
  useEffect(() => {
    if ((on || panelOpen) && !libraryLoaded && signedIn() && pathname !== '/login' && pathname !== '/register') {
      refresh().catch(() => {});
    }
  }, [on, panelOpen, libraryLoaded, refresh, pathname]);

  if (quiet) return null;

  const { playing, title, index, count, volume, currentTrack } = player;
  const label = on ? 'Tắt nhạc Giáng sinh' : 'Bật nhạc Giáng sinh';

  return (
    <div className={`music-player ${on ? 'music-player-on' : ''}`} aria-label="Nhạc Giáng sinh">
      {panelOpen && <MyMusicPanel player={player} onClose={() => setPanelOpen(false)} />}

      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        title={label}
        className="music-switch"
        onClick={player.toggle}
      >
        <span className="music-switch-knob" aria-hidden="true">
          {on ? '♫' : '♪'}
        </span>
      </button>

      {!on && <span className="music-player-hint">Nhạc Noel</span>}

      {on && (
        <>
          <div className="music-now">
            <span className={`music-eq ${playing ? 'music-eq-playing' : ''}`} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="music-title" title={currentTrack?.license ? `${title} — ${currentTrack.license}` : title}>
              {currentTrack?.kind === 'user' && <span className="music-mine-dot" title="Nhạc của bạn" />}
              {title}
            </span>
            <span className="music-count">
              {index + 1}/{count}
              {!playing && ' · bấm bất kỳ đâu để phát'}
            </span>
          </div>
          <div className="music-buttons">
            <button type="button" className="music-btn" onClick={player.prev} aria-label="Bài trước" title="Bài trước">
              ⏮
            </button>
            <button type="button" className="music-btn" onClick={player.next} aria-label="Bài tiếp" title="Bài tiếp">
              ⏭
            </button>
          </div>
          <label className="music-volume" title={`Âm lượng ${Math.round(volume * 100)}%`}>
            <span aria-hidden="true">{volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}</span>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={Math.round(volume * 100)}
              onChange={(e) => player.setVolume(Number(e.target.value) / 100)}
              aria-label="Âm lượng"
            />
          </label>
        </>
      )}

      {signedIn() && (
        <button
          type="button"
          className={`music-btn music-mine-btn ${panelOpen ? 'is-open' : ''}`}
          onClick={() => setPanelOpen((o) => !o)}
          aria-expanded={panelOpen}
          aria-label="Nhạc của tôi"
          title="Nhạc của tôi — tải bài hát của bạn lên"
        >
          ＋♫
        </button>
      )}
    </div>
  );
}

function MyMusicPanel({ player, onClose }) {
  const fileRef = useRef(null);
  const sharedFileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null); // { name, done, total, fraction }
  const [error, setError] = useState('');
  const [limits, setLimits] = useState({ max_bytes: 15 << 20, max_count: 20 });
  const [license, setLicense] = useState('');
  const admin = isAdmin();

  const indexed = player.list.map((t, i) => ({ ...t, index: i }));
  const mine = indexed.filter((t) => t.kind === 'user');
  const shared = indexed.filter((t) => t.kind === 'shared');

  // opts.license set: the files go to the shared list (admins only).
  async function handleFiles(files, opts = {}) {
    const list = Array.from(files || []);
    if (!list.length) return;
    setBusy(true);
    setError('');
    const failures = [];
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      if (file.size > limits.max_bytes) {
        failures.push(`${file.name}: quá ${mb(limits.max_bytes)}`);
        continue;
      }
      setProgress({ name: file.name, done: i, total: list.length, fraction: 0 });
      try {
        await uploadMusic(file, {
          ...opts,
          onProgress: (f) => setProgress({ name: file.name, done: i, total: list.length, fraction: f }),
        });
      } catch (err) {
        failures.push(`${file.name}: ${err.message}`);
      }
    }
    try {
      const lib = await player.refresh();
      if (lib) setLimits({ max_bytes: lib.max_bytes, max_count: lib.max_count });
    } catch {
      // the list stays as it was
    }
    setProgress(null);
    setBusy(false);
    if (failures.length) setError(failures.join(' · '));
    for (const ref of [fileRef, sharedFileRef]) if (ref.current) ref.current.value = '';
  }

  async function handleDelete(track) {
    setBusy(true);
    setError('');
    try {
      await (track.kind === 'shared' ? deleteSharedMusic(track.id) : deleteMusic(track.id));
      await player.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function trackList(tracks, canDelete) {
    return (
      <ol className="music-panel-list">
        {tracks.map((t) => (
          <li key={t.key} className={t.index === player.index && player.on ? 'is-current' : ''}>
            <button
              type="button"
              className="music-panel-play"
              onClick={() => player.play(t.index)}
              title={`Phát "${t.title}"`}
              disabled={busy}
            >
              {t.index === player.index && player.playing ? '♫' : '▶'}
            </button>
            <span className="music-panel-name">
              <span className="music-panel-title" title={t.title}>
                {t.title}
              </span>
              {t.license && (
                <span className="music-panel-license" title={t.license}>
                  {t.license}
                </span>
              )}
            </span>
            {canDelete && (
              <button
                type="button"
                className="music-panel-delete"
                onClick={() => handleDelete(t)}
                aria-label={`Xoá ${t.title}`}
                title="Xoá bài này"
                disabled={busy}
              >
                ✕
              </button>
            )}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <div className="music-panel" role="dialog" aria-label="Nhạc">
      <div className="music-panel-head">
        <strong>{shared.length || admin ? 'Nhạc chung' : 'Nhạc của tôi'}</strong>
        <button type="button" className="music-panel-close" onClick={onClose} aria-label="Đóng">
          ×
        </button>
      </div>

      {(shared.length > 0 || admin) && (
        <section className="music-panel-section">
          <p className="music-panel-note">
            Mọi người đều nghe. {shared.length ? 'Nguồn và giấy phép ghi dưới mỗi bài.' : 'Chưa có bài nào — đang phát nhạc Noel có sẵn.'}
          </p>
          {shared.length > 0 && trackList(shared, admin)}
          {admin && (
            <div className="music-panel-admin">
              <label className="music-panel-field">
                <span>Nguồn · giấy phép (bắt buộc)</span>
                <input
                  type="text"
                  value={license}
                  onChange={(e) => setLicense(e.target.value)}
                  placeholder="VD: CC0 · pixabay.com/music/…"
                  maxLength={300}
                  disabled={busy}
                />
              </label>
              <input
                ref={sharedFileRef}
                type="file"
                accept={ACCEPT}
                multiple
                hidden
                onChange={(e) => handleFiles(e.target.files, { license: license.trim() })}
              />
              <button
                type="button"
                className="music-panel-upload music-panel-upload-shared"
                onClick={() => sharedFileRef.current?.click()}
                disabled={busy || !license.trim()}
                title={license.trim() ? '' : 'Ghi nguồn và giấy phép trước'}
              >
                ＋ Tải nhạc chung lên
              </button>
              <p className="music-panel-hint">Chỉ tải nhạc được phép phát công khai (CC0, CC-BY, royalty-free…).</p>
            </div>
          )}
          <strong className="music-panel-subhead">Nhạc của tôi</strong>
        </section>
      )}

      <p className="music-panel-note">
        Chỉ mình bạn nghe được. Phát sau {shared.length ? 'nhạc chung' : 'các bài Noel có sẵn'}. Tối đa {limits.max_count} bài, mỗi bài ≤{' '}
        {mb(limits.max_bytes)}.
      </p>

      {mine.length === 0 && !progress && <p className="music-panel-empty">Chưa có bài nào — tải bài đầu tiên lên nhé.</p>}

      {mine.length > 0 && trackList(mine, true)}

      {progress && (
        <div className="music-panel-progress" aria-live="polite">
          <span>
            Đang tải {progress.total > 1 ? `${progress.done + 1}/${progress.total} · ` : ''}
            {progress.name}
          </span>
          <span className="music-panel-bar">
            <i style={{ width: `${Math.round(progress.fraction * 100)}%` }} />
          </span>
        </div>
      )}

      {error && <p className="music-panel-error">{error}</p>}

      <input ref={fileRef} type="file" accept={ACCEPT} multiple hidden onChange={(e) => handleFiles(e.target.files)} />
      <button
        type="button"
        className="music-panel-upload"
        onClick={() => fileRef.current?.click()}
        disabled={busy || mine.length >= limits.max_count}
      >
        {busy && progress ? 'Đang tải lên…' : '＋ Tải nhạc lên'}
      </button>
    </div>
  );
}
