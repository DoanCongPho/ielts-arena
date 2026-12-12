import './HighlightToolbar.css';

// HighlightToolbar is the floating menu over a text selection (see
// useTextHighlights): "Tô đậm" marks it, and "Ghi chú", when the page
// keeps notes (onNote), pins a note to it (see useNotes).
// A review labels the highlight as saving the word to the vocabulary list.
export default function HighlightToolbar({ selection, onApply, onNote, toolbarRef, label = 'Tô đậm', noteLabel = 'Ghi chú' }) {
  if (!selection) return null;
  return (
    <div
      ref={toolbarRef}
      className="reading-highlight-toolbar"
      role="toolbar"
      aria-label="Văn bản đã chọn"
      style={{ left: selection.x, top: selection.y }}
      // Keep the selection while a button is pressed.
      onMouseDown={(e) => e.preventDefault()}
    >
      {onNote && (
        <button type="button" className="reading-highlight-action" onClick={onNote}>
          <NoteIcon />
          <span>{noteLabel}</span>
        </button>
      )}
      <button type="button" className="reading-highlight-action" onClick={onApply}>
        <MarkerIcon />
        <span>{label}</span>
      </button>
    </div>
  );
}

function NoteIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4V5z" strokeLinejoin="round" />
      <path d="M8 8h8M8 12h5" strokeLinecap="round" />
    </svg>
  );
}

function MarkerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M15 4l5 5-9 9H6v-5l9-9z" strokeLinejoin="round" />
      <path d="M4 21h8" strokeLinecap="round" stroke="var(--highlighter-yellow, #fde047)" strokeWidth="3" />
    </svg>
  );
}
