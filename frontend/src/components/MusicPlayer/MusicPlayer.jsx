import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  decideShareRequest,
  deleteMusic,
  deleteSharedMusic,
  getShareRequests,
  reorderSharedMusic,
  requestShareMusic,
  uploadMusic,
} from '../../lib/api';
import { isAdmin } from '../../lib/auth';
import { useCarolPlayer } from '../../lib/carolPlayer';
import { isQuietRoute } from '../../lib/quietRoutes';
import './MusicPlayer.css';

const signedIn = () => !!localStorage.getItem('access_token');
const ACCEPT = '.mp3,.m4a,.aac,.ogg,.oga,.opus,.wav,.webm,.flac,audio/*';
// The server's cap on shared tracks (music.MaxSharedTracks).
const MAX_SHARED = 100;
const mb = (bytes) => `${(bytes / (1 << 20)).toFixed(1)} MB`;

// MusicPlayer is the corner remote for the music box (lib/carolPlayer.js):
// on/off, previous/next and volume, plus a panel listing the shared tracks
// everyone hears (admins upload, remove and drag them into order there,
// and approve the tracks learners propose for it) and "Nhạc của tôi", where a learner uploads their own songs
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
  const admin = isAdmin();

  // Admins: learners' proposals waiting (null until loaded).
  const [requests, setRequests] = useState(null);
  const preview = useRef(null);
  const [previewing, setPreviewing] = useState(null); // the proposal playing

  useEffect(() => {
    if (!admin) return;
    getShareRequests()
      .then((list) => setRequests(list || []))
      .catch(() => setRequests([]));
  }, [admin]);

  // Stops a proposal's preview when the panel closes.
  useEffect(() => () => preview.current?.pause(), []);

  // Plays (or stops) a proposal, pausing the music player meanwhile.
  function togglePreview(req) {
    const a = preview.current || (preview.current = new Audio());
    if (a.dataset.id === String(req.id) && !a.paused) {
      a.pause();
      setPreviewing(null);
      return;
    }
    if (player.playing) player.toggle();
    a.src = req.url;
    a.dataset.id = String(req.id);
    a.onended = () => setPreviewing(null);
    a.play().then(
      () => setPreviewing(req.id),
      () => setPreviewing(null),
    );
  }

  async function decide(req, decision) {
    setBusy(true);
    setError('');
    try {
      preview.current?.pause();
      setPreviewing(null);
      await decideShareRequest(req.id, decision);
      setRequests((list) => list.filter((r) => r.id !== req.id));
      await player.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function propose(track) {
    setBusy(true);
    setError('');
    try {
      await requestShareMusic(track.id);
      await player.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // While an admin drags a shared track: the keys in their new order.
  const [order, setOrder] = useState(null);
  const [dragKey, setDragKey] = useState(null);

  const indexed = player.list.map((t, i) => ({ ...t, index: i }));
  const mine = indexed.filter((t) => t.kind === 'user');
  const sharedSaved = indexed.filter((t) => t.kind === 'shared');
  const shared = order ? order.map((k) => sharedSaved.find((t) => t.key === k)).filter(Boolean) : sharedSaved;

  // Moves the dragged track to where another one is.
  function dragOver(e, overKey) {
    e.preventDefault();
    if (!dragKey || overKey === dragKey) return;
    setOrder((keys) => {
      const list = [...(keys || sharedSaved.map((t) => t.key))];
      const from = list.indexOf(dragKey);
      const to = list.indexOf(overKey);
      if (from < 0 || to < 0) return keys;
      list.splice(to, 0, ...list.splice(from, 1));
      return list;
    });
  }

  // Saves an order (keys) if it differs from the saved one.
  async function saveOrder(keys) {
    setDragKey(null);
    if (!keys || keys.join() === sharedSaved.map((t) => t.key).join()) {
      setOrder(null);
      return;
    }
    setOrder(keys);
    setBusy(true);
    setError('');
    try {
      await reorderSharedMusic(keys.map((k) => sharedSaved.find((t) => t.key === k).id));
      await player.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setOrder(null);
      setBusy(false);
    }
  }

  // ↑/↓ on a track's grip moves it one place.
  function nudge(e, key) {
    const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const keys = shared.map((t) => t.key);
    const from = keys.indexOf(key);
    const to = from + step;
    if (to < 0 || to >= keys.length) return;
    keys.splice(to, 0, ...keys.splice(from, 1));
    saveOrder(keys).then(() => document.querySelector(`[data-grip="${key}"]`)?.focus());
  }

  // opts.shared: the files go to the shared list (admins only).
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

  // The proposal control beside one of the learner's own tracks.
  function shareState(t) {
    if (t.requestStatus === 'pending') return <span className="music-panel-badge">Chờ duyệt</span>;
    if (t.requestStatus === 'approved') return <span className="music-panel-badge is-approved">Đã vào nhạc chung</span>;
    return (
      <button
        type="button"
        className="music-panel-propose"
        onClick={() => propose(t)}
        disabled={busy}
        title={t.requestStatus === 'rejected' ? 'Đã bị từ chối · đề xuất lại' : 'Đề xuất bài này cho nhạc chung (admin duyệt)'}
      >
        {t.requestStatus === 'rejected' ? 'Đề xuất lại' : 'Đề xuất'}
      </button>
    );
  }

  function trackList(tracks, canDelete, reorderable = false, extra = null) {
    return (
      <ol className="music-panel-list">
        {tracks.map((t) => (
          <li
            key={t.key}
            className={`${t.index === player.index && player.on ? 'is-current' : ''} ${dragKey === t.key ? 'is-dragging' : ''}`}
            onDragOver={reorderable ? (e) => dragOver(e, t.key) : undefined}
            onDrop={reorderable ? (e) => e.preventDefault() : undefined}
          >
            {reorderable && (
              <span
                className="music-panel-grip"
                data-grip={t.key}
                draggable={!busy}
                tabIndex={busy ? -1 : 0}
                role="button"
                aria-label={`Kéo để đổi thứ tự "${t.title}" (hoặc dùng phím ↑ ↓)`}
                title="Kéo để đổi thứ tự"
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', t.key);
                  // Drag the whole row, not just the grip.
                  const row = e.currentTarget.closest('li');
                  if (row) e.dataTransfer.setDragImage(row, 12, row.offsetHeight / 2);
                  setDragKey(t.key);
                  setOrder(sharedSaved.map((s) => s.key));
                }}
                onDragEnd={() => saveOrder(order)}
                onKeyDown={(e) => nudge(e, t.key)}
              >
                ⠿
              </span>
            )}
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
            {extra?.(t)}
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
            Mọi người đều nghe.{shared.length ? '' : ' Chưa có bài nào — đang phát nhạc Noel có sẵn.'}
          </p>
          {shared.length > 0 && trackList(shared, admin, admin && shared.length > 1)}
          {admin && requests?.length > 0 && (
            <div className="music-panel-requests">
              <strong className="music-panel-requests-head">Đề xuất từ người dùng ({requests.length})</strong>
              <ol className="music-panel-list">
                {requests.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      className="music-panel-play"
                      onClick={() => togglePreview(r)}
                      title={previewing === r.id ? 'Dừng nghe thử' : `Nghe thử "${r.title}"`}
                      disabled={busy}
                    >
                      {previewing === r.id ? '■' : '▶'}
                    </button>
                    <span className="music-panel-name">
                      <span className="music-panel-title" title={r.title}>
                        {r.title}
                      </span>
                      <span className="music-panel-license">bởi {r.user_name}</span>
                    </span>
                    <button
                      type="button"
                      className="music-panel-approve"
                      onClick={() => decide(r, 'approve')}
                      disabled={busy}
                      aria-label={`Duyệt ${r.title}`}
                      title="Duyệt: thêm vào nhạc chung"
                    >
                      ✓
                    </button>
                    <button
                      type="button"
                      className="music-panel-delete"
                      onClick={() => decide(r, 'reject')}
                      disabled={busy}
                      aria-label={`Từ chối ${r.title}`}
                      title="Từ chối"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {admin && (
            <div className="music-panel-admin">
              <input
                ref={sharedFileRef}
                type="file"
                accept={ACCEPT}
                multiple
                hidden
                onChange={(e) => handleFiles(e.target.files, { shared: true })}
              />
              <button
                type="button"
                className="music-panel-upload music-panel-upload-shared"
                onClick={() => sharedFileRef.current?.click()}
                disabled={busy || shared.length >= MAX_SHARED}
              >
                ＋ Tải nhạc chung lên
              </button>
            </div>
          )}
          <strong className="music-panel-subhead">Nhạc của tôi</strong>
        </section>
      )}

      <p className="music-panel-note">
        Chỉ mình bạn nghe được, trừ khi bạn bấm “Đề xuất” và admin duyệt cho vào nhạc chung. Tối đa {limits.max_count} bài,
        mỗi bài ≤ {mb(limits.max_bytes)}.
      </p>

      {mine.length === 0 && !progress && <p className="music-panel-empty">Chưa có bài nào — tải bài đầu tiên lên nhé.</p>}

      {mine.length > 0 && trackList(mine, true, false, shareState)}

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
