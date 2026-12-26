// Empty by default: the app talks to its own origin and a proxy routes
// /api to the backend (nginx in production, Vite's dev server locally).
// That keeps every request same-origin, so there is no CORS anywhere in
// the stack. Set VITE_API_BASE only to point a build at a remote API.
export const API_BASE = import.meta.env.VITE_API_BASE || '';

// --- Waking the API ---
//
// The API runs on Render's free plan, which puts it to sleep when idle; the
// first request after that waits for it to boot, and the proxy in front of
// it (Vercel) answers 502/503/504 if that takes too long. apiFetch retries
// those instead of failing, and while it does, `serverWaking` is true so
// ServerWakeBanner can say "Máy chủ đang khởi động".
//
// Render's edge (Cloudflare) can also answer for a sleeping API with a 429
// "Just a moment…" page meant to check for a real browser. Requests coming
// through the proxy can't pass that check, so they never wake the API. The
// learner's own browser can: wakeDirectly calls Render without the proxy,
// and if that isn't enough the banner offers a link to open it in a tab.

const WAKE_DELAYS_MS = [2000, 4000, 6000, 8000, 10000, 12000, 15000, 15000, 15000];
const WAKE_EVENT = 'server:waking';
export const WAKE_URL = import.meta.env.VITE_API_WAKE_URL || 'https://ielts-arena-api.onrender.com/health';
const WAKE_PING_EVERY_MS = 15000;
// Challenged this many times in a row, a request asks for the banner's link.
const CHALLENGES_BEFORE_LINK = 4;
// How many requests are currently waiting for the API to wake; the banner
// shows while any is, so one finishing doesn't hide it for the others.
let wakingRequests = 0;
let wakeLinkNeeded = false;
let lastWakePing = -Infinity;

function changeWaking(delta) {
  const before = wakingRequests > 0;
  wakingRequests += delta;
  if (wakingRequests === 0) wakeLinkNeeded = false;
  if (before !== wakingRequests > 0) window.dispatchEvent(new Event(WAKE_EVENT));
}

// isEdgeChallenge spots Cloudflare's 429 page. The API's own errors are JSON.
function isEdgeChallenge(res) {
  if (res?.status !== 429) return false;
  return res.headers.get('cf-mitigated') === 'challenge'
    || !(res.headers.get('content-type') || '').includes('json');
}

// wakeDirectly pings Render from this browser. The answer can't be read
// (no-cors) and doesn't matter: arriving is what starts the API.
function wakeDirectly() {
  const now = performance.now();
  if (now - lastWakePing < WAKE_PING_EVERY_MS) return;
  lastWakePing = now;
  fetch(WAKE_URL, { mode: 'no-cors', cache: 'no-store', credentials: 'omit' }).catch(() => {});
}

function askForWakeLink() {
  if (wakeLinkNeeded) return;
  wakeLinkNeeded = true;
  window.dispatchEvent(new Event(WAKE_EVENT));
}

export function isWakeLinkNeeded() {
  return wakeLinkNeeded;
}

export function isServerWaking() {
  return wakingRequests > 0;
}

export function onServerWakingChange(listener) {
  window.addEventListener(WAKE_EVENT, listener);
  return () => window.removeEventListener(WAKE_EVENT, listener);
}

export class ServerAsleepError extends Error {
  constructor() {
    super('Máy chủ đang khởi động lâu hơn bình thường. Bạn thử lại sau ít phút nhé.');
    this.name = 'ServerAsleepError';
  }
}

// apiFetch is fetch that waits out a sleeping API. A 502/503 or an edge
// challenge means the API never got the request, so any is safe to resend.
// A 504 or a dropped connection may mean the API did get it, so those are
// retried only for requests that are safe to repeat: GET/HEAD, or when the
// caller says so with { retryUnsure: true } (signing in, refreshing a token).
export async function apiFetch(url, options = {}, { retryUnsure = false } = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const safeToRepeat = retryUnsure || method === 'GET' || method === 'HEAD';
  let waiting = false;
  let challenges = 0;
  try {
    for (let attempt = 0; ; attempt++) {
      let res = null;
      try {
        res = await fetch(url, options);
      } catch (err) {
        if (!safeToRepeat || options.signal?.aborted) throw err;
      }
      const challenged = isEdgeChallenge(res);
      const asleep = challenged || res === null || res.status === 502 || res.status === 503 || (res.status === 504 && safeToRepeat);
      if (!asleep) return res;
      if (attempt >= WAKE_DELAYS_MS.length) throw new ServerAsleepError();
      if (!waiting) {
        waiting = true;
        changeWaking(1);
      }
      if (challenged) {
        wakeDirectly();
        challenges += 1;
        if (challenges >= CHALLENGES_BEFORE_LINK) askForWakeLink();
      }
      await new Promise((resolve) => setTimeout(resolve, WAKE_DELAYS_MS[attempt]));
    }
  } finally {
    if (waiting) changeWaking(-1);
  }
}

function authHeaders() {
  const token = localStorage.getItem('access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Multiple requests can hit a 401 around the same time (e.g. a page that
// fires several API calls on mount). Sharing one in-flight refresh promise
// stops that from turning into a burst of parallel /auth/refresh calls.
let refreshPromise = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = localStorage.getItem('refresh_token');
      if (!refreshToken) return false;
      try {
        const res = await apiFetch(
          `${API_BASE}/api/auth/refresh`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: refreshToken }),
          },
          { retryUnsure: true },
        );
        if (!res.ok) return false;
        const body = await res.json();
        localStorage.setItem('access_token', body.data.access_token);
        localStorage.setItem('refresh_token', body.data.refresh_token);
        return true;
      } catch {
        return false;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function forceLogout() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user_role');
  window.location.href = '/login?reason=expired';
}

async function request(path, options = {}, retry = true) {
  const res = await apiFetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...options.headers,
    },
  });

  if (res.status === 401 && retry) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return request(path, options, false);
    }
    forceLogout();
    throw new Error('Session expired, please sign in again');
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.message || `Request failed (${res.status})`);
  }
  return body?.data;
}

// listTests fetches one page of official tests. filter narrows them on the
// server ({task_type, series, volume}), so pagination counts only matching tests.
export function listTests(skill, page = 1, filter = {}) {
  const params = new URLSearchParams({ skill, page: String(page) });
  for (const [k, v] of Object.entries(filter)) {
    if (v) params.set(k, v);
  }
  return request(`/api/tests?${params}`);
}

export function getTest(id) {
  return request(`/api/tests/${id}`);
}

// getAnswerKey returns a graded test's {questions, transcripts}: answers,
// explanations and evidence keyed by question_order, plus each listening
// section's transcript. 403 until the user has a graded attempt at it.
export function getAnswerKey(testId) {
  return request(`/api/tests/${testId}/answer-key`);
}

export function createTest(payload) {
  return request('/api/tests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// submitAnswer queues an answer for grading. The API answers 202 with a
// "pending" submission — grading happens in a background worker — so the
// caller follows up with waitForGrading() rather than reading a score off
// this response.
export function submitAnswer(testId, payload) {
  return request('/api/submissions', {
    method: 'POST',
    body: JSON.stringify({ test_id: testId, payload }),
  });
}

// Statuses that mean the grading worker is done with a submission, one way
// or another. Anything else ("pending", "grading") means keep waiting.
const SETTLED_STATUSES = new Set(['graded', 'failed']);

export function isSettled(status) {
  return SETTLED_STATUSES.has(status);
}

/**
 * Polls a submission until grading settles, then returns it.
 *
 * Writing/speaking go out to an LLM, so this can legitimately take tens of
 * seconds; reading/listening are graded in-process and usually settle on
 * the first or second poll. onTick is called with each intermediate
 * submission so the UI can show progress.
 */
export async function waitForGrading(submissionId, { intervalMs = 1500, timeoutMs = 180000, onTick, signal } = {}) {
  const deadline = Date.now() + timeoutMs;

  for (;;) {
    // signal lets a page stop waiting when the learner leaves it.
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const sub = await getSubmission(submissionId);
    if (isSettled(sub.status)) {
      // Grading just finished, which may have granted XP server-side —
      // let ProfileHud know to refetch without prop-drilling it down.
      window.dispatchEvent(new Event('profile:refresh'));
      return sub;
    }
    if (onTick) onTick(sub);
    if (Date.now() >= deadline) {
      throw new Error('Bài đang được chấm lâu hơn dự kiến. Bạn có thể xem lại trong mục Lịch sử làm bài.');
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

export function getScore(submissionId) {
  return request(`/api/submissions/${submissionId}/score`);
}

export function listSubmissions(page = 1) {
  return request(`/api/submissions?page=${page}`);
}

export function getSubmission(id) {
  return request(`/api/submissions/${id}`);
}

export function getProfile() {
  return request('/api/profile');
}

// --- My music (uploads for the music player) ---

// getMusic returns the caller's own tracks and the shared ones everyone
// hears: {tracks: [{id, title, url, size_bytes, created_at}], shared:
// [{id, title, license, url, ...}], max_bytes, max_count}.
export function getMusic() {
  return request('/api/music');
}

export function deleteMusic(id) {
  return request(`/api/music/${id}`, { method: 'DELETE' });
}

// requestShareMusic proposes one of the caller's own tracks for the shared
// list; an admin approves or rejects it.
export function requestShareMusic(id) {
  return request(`/api/music/${id}/share-request`, { method: 'POST' });
}

// getShareRequests lists learners' proposals waiting for an admin:
// [{id, track_id, title, url, user_name, created_at}].
export function getShareRequests() {
  return request('/api/music/shared/requests');
}

// decideShareRequest approves ('approve') or rejects ('reject') a proposal.
export function decideShareRequest(id, decision) {
  return request(`/api/music/shared/requests/${id}/${decision}`, { method: 'POST' });
}

// reorderSharedMusic puts the shared tracks in a new order (admins only):
// ids must list every shared track once.
export function reorderSharedMusic(ids) {
  return request('/api/music/shared/order', { method: 'PUT', body: JSON.stringify({ ids }) });
}

// deleteSharedMusic removes a shared track (admins only).
export function deleteSharedMusic(id) {
  return request(`/api/music/shared/${id}`, { method: 'DELETE' });
}

// uploadMusic sends one audio file: it asks the API for a slot, PUTs the
// bytes straight to it (the bucket, not through the API), then confirms.
// onProgress gets 0..1 while the bytes go up. Resolves to the new track.
// With `shared` it adds a track every learner hears instead (admins only).
export async function uploadMusic(file, { title = '', shared = false, onProgress } = {}) {
  const base = shared ? '/api/music/shared' : '/api/music';
  const slot = await request(`${base}/uploads`, {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, size: file.size }),
  });
  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', slot.upload_url);
    xhr.setRequestHeader('Content-Type', slot.content_type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Tải file lên thất bại (${xhr.status}).`)));
    xhr.onerror = () => reject(new Error('Mất kết nối khi tải file lên.'));
    xhr.send(file);
  });
  return request(base, {
    method: 'POST',
    body: JSON.stringify({ key: slot.key, filename: file.name, title }),
  });
}

// --- Leaderboard ---

// getLeaderboard ranks learners by 'xp' or 'attempts' (finished tests)
// over `period`, 'week' (since Monday 00:00 Vietnam time) or 'all':
// {sort, period, week_start, week_end, total, entries: [{rank, user_id, name, image_url, equipped_avatar,
// equipped_frame, level, xp, attempts, skills: {reading, listening,
// writing, speaking}, is_me}], me} — `me` is the caller's row when it's
// below the entries shown.
export function getLeaderboard(sort = 'xp', period = 'all', limit = 50) {
  const params = new URLSearchParams({ sort, period, limit: String(limit) });
  return request(`/api/leaderboard?${params}`);
}

// --- XP shop ---

// getShop returns {xp_balance, equipped_avatar, equipped_frame, items:
// [{id, kind, name, price, season, owned, equipped, on_sale}]}.
export function getShop() {
  return request('/api/shop');
}

// purchaseItem spends XP on an item; resolves to the updated shop.
export function purchaseItem(itemId) {
  return request('/api/shop/purchase', { method: 'POST', body: JSON.stringify({ item_id: itemId }) });
}

// equipItem wears an owned item in its slot ('avatar' | 'frame'); an empty
// itemId takes off what's there. Resolves to the updated shop.
export function equipItem(kind, itemId) {
  return request('/api/shop/equip', { method: 'POST', body: JSON.stringify({ kind, item_id: itemId || '' }) });
}

// --- Speaking ---

// getSpeakingScript returns the examiner's script for a speaking test:
// {test_id, mode, lines: [{kind, part, text, question_id, seconds, audio_url}]}.
// audio_url is missing while a line's examiner recording is still being
// made; the runner reads that line with browser speech instead.
export function getSpeakingScript(testId) {
  return request(`/api/speaking/tests/${testId}/script`);
}

// requestUploadSlots returns `count` {key, upload_url} pairs to PUT
// recordings to. ext is the recording's container (webm, ogg, mp4, m4a).
export function requestUploadSlots(count, ext) {
  return request('/api/speaking/uploads', {
    method: 'POST',
    body: JSON.stringify({ count, ext }),
  });
}

// uploadRecording PUTs a recording to its upload link. The link is either
// straight to the storage bucket or a signed path on this server, so it
// carries its own authorisation and gets no bearer token.
export async function uploadRecording(uploadUrl, blob) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(uploadUrl, {
        method: 'PUT',
        body: blob,
        headers: { 'Content-Type': blob.type || 'application/octet-stream' },
      });
      if (res.ok) return;
      if (attempt >= 3) throw new Error(`Tải bản ghi âm lên thất bại (${res.status})`);
    } catch (err) {
      if (attempt >= 3) throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
  }
}

export function getRecordings(submissionId) {
  return request(`/api/speaking/submissions/${submissionId}/recordings`);
}

export function listCustomSpeaking(page = 1) {
  return request(`/api/speaking/custom?page=${page}`);
}

// createCustomSpeaking saves a custom test: {title, part1?, part2?, part3?},
// each part {bank_test_id} or {custom: <part content>}. Resolves to
// {test, warnings}.
export function createCustomSpeaking(body) {
  return request('/api/speaking/custom', { method: 'POST', body: JSON.stringify(body) });
}

export function updateCustomSpeaking(id, body) {
  return request(`/api/speaking/custom/${id}`, { method: 'PUT', body: JSON.stringify(body) });
}

export function deleteCustomSpeaking(id) {
  return request(`/api/speaking/custom/${id}`, { method: 'DELETE' });
}

// generateSpeakingParts drafts Part 1 and/or Part 3 around a Part 2 cue
// card, for the user to edit. Nothing is saved.
export function generateSpeakingParts(part2, { part1 = false, part3 = true } = {}) {
  return request('/api/speaking/custom/generate', {
    method: 'POST',
    body: JSON.stringify({ part2, part1, part3 }),
  });
}
