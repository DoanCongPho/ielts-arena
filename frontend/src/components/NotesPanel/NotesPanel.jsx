import { useEffect, useRef } from 'react';
import './NotesPanel.css';

// NotesPanel is the notes side panel on the right of an attempt page (see
// useNotes): each note shows where it was made ("Part 1", from
// `labelFor(scope)`) and the text it's pinned to, with a box to type the
// note in and a delete button. Clicking the heading of a note made in
// another part goes there (onGo). A new note, or one opened from its
// text, is scrolled to and focused (focusId, then onFocused).
// The exam view names it in English like the rest of its screen (`title`,
// `deleteLabel`, `placeholder`), and passes onToggleMarks to show or hide
// the underlines on noted text (the eye button).
export default function NotesPanel({
  notes,
  labelFor,
  onChange,
  onDelete,
  onClose,
  onGo,
  focusId,
  onFocused,
  title = 'Ghi chú',
  deleteLabel = 'Xoá',
  placeholder = 'Ghi chú của bạn...',
  marksShown = true,
  onToggleMarks,
}) {
  const listRef = useRef(null);

  useEffect(() => {
    if (!focusId) return;
    const box = listRef.current?.querySelector(`[data-note-id="${focusId}"] textarea`);
    if (box) {
      box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      box.focus({ preventScroll: true });
    }
    onFocused?.();
  }, [focusId, onFocused]);

  return (
    <aside className="notes-panel" aria-label="Ghi chú">
      <header className="notes-panel-head">
        <h2>{title}</h2>
        {onToggleMarks && (
          <button
            type="button"
            className={`notes-panel-close notes-panel-eye ${marksShown ? '' : 'notes-panel-eye-off'}`}
            onClick={onToggleMarks}
            aria-pressed={marksShown}
            aria-label={marksShown ? 'Ẩn đánh dấu ghi chú trong bài' : 'Hiện đánh dấu ghi chú trong bài'}
            title={marksShown ? 'Ẩn đánh dấu ghi chú' : 'Hiện đánh dấu ghi chú'}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" strokeLinejoin="round" />
              <circle cx="12" cy="12" r="3" />
              {!marksShown && <path d="M4 4l16 16" strokeLinecap="round" />}
            </svg>
          </button>
        )}
        <button type="button" className="notes-panel-close" onClick={onClose} aria-label="Đóng ghi chú" title="Đóng">
          ✕
        </button>
      </header>

      <div className="notes-panel-list" ref={listRef}>
        {notes.length === 0 && (
          <p className="notes-panel-empty">
            Bôi đen một đoạn trong bài hoặc câu hỏi rồi chọn <strong>Ghi chú</strong> để ghi lại ý của bạn.
          </p>
        )}
        {notes.map((n) => (
          <div key={n.id} className="notes-card" data-note-id={n.id}>
            <button type="button" className="notes-card-ref" onClick={() => onGo?.(n)} title="Đi tới đoạn này">
              <strong>{labelFor(n.scope)}</strong>
              <span>{n.excerpt}</span>
            </button>
            <textarea
              className="notes-card-body"
              value={n.body}
              placeholder={placeholder}
              rows={3}
              onChange={(e) => onChange(n.id, e.target.value)}
            />
            <button type="button" className="notes-card-delete" onClick={() => onDelete(n.id)}>
              {deleteLabel}
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}

// NotesToggle is the header button that shows or hides the panel, with
// how many notes there are.
export function NotesToggle({ count, open, onClick }) {
  return (
    <button
      type="button"
      className={`notes-toggle ${open ? 'notes-toggle-open' : ''}`}
      onClick={onClick}
      aria-pressed={open}
      title={open ? 'Ẩn ghi chú' : 'Xem ghi chú'}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V5z" strokeLinejoin="round" />
        <path d="M8 8h8M8 12h5" strokeLinecap="round" />
      </svg>
      <span>Ghi chú</span>
      {count > 0 && <span className="notes-toggle-count">{count}</span>}
    </button>
  );
}
