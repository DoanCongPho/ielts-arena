import { useContext } from 'react';
import { splitHighlightSegments, splitLayeredSegments } from '../../lib/highlightText';
import { NotesContext } from '../../lib/useNotes';
import './HighlightableText.css';

// HighlightableText renders `text` split into plain/highlighted segments
// per `ranges` (character offsets — see lib/highlightText). It carries a
// `data-highlight-key` attribute that the page's mouseup handler (see
// useTextHighlights) uses to find which texts were selected and compute
// offsets against, and click-to-remove on already-highlighted spans. Used
// for the reading passage paragraphs as well as question instructions,
// question text and options, so keywords can be marked anywhere on the
// page.
// `evidence`, in a graded review, marks the passage text the answer key
// cites as a separate, non-removable layer. Text a note is pinned to (from
// NotesContext, see useNotes) is underlined; clicking it opens the note.
export default function HighlightableText({ id, text, ranges, evidence, onRemoveRange, as: Tag = 'span', className }) {
  const notes = useContext(NotesContext);
  const noteRanges = notes?.ranges[id] || [];
  const layered = evidence?.length || noteRanges.length;
  const segments = layered
    ? splitLayeredSegments(text, ranges || [], evidence || [], noteRanges)
    : splitHighlightSegments(text, ranges || []);

  // A click inside an answer option's <label> would also pick that
  // option: preventDefault keeps it to removing the highlight or opening
  // the note.
  function removeRange(e, seg) {
    e.preventDefault();
    onRemoveRange?.(id, seg.start, seg.end);
  }
  function openNote(e, seg) {
    e.preventDefault();
    notes?.show(seg.noteId);
  }

  return (
    <Tag data-highlight-key={id} className={className}>
      {segments.map((seg, i) => {
        const noteClass = seg.noteId ? 'note-mark' : '';
        if (seg.highlighted) {
          return (
            <mark
              key={i}
              className={`reading-highlight-mark ${seg.evidence ? 'reading-evidence-mark' : ''} ${noteClass}`}
              title="Bấm để bỏ tô đậm"
              onClick={(e) => removeRange(e, seg)}
            >
              {seg.text}
            </mark>
          );
        }
        if (seg.noteId) {
          return (
            <mark
              key={i}
              className={`${seg.evidence ? 'reading-evidence-mark' : ''} ${noteClass}`}
              title="Bấm để mở ghi chú"
              onClick={(e) => openNote(e, seg)}
            >
              {seg.text}
            </mark>
          );
        }
        if (seg.evidence) {
          return (
            <mark key={i} className="reading-evidence-mark">
              {seg.text}
            </mark>
          );
        }
        return <span key={i}>{seg.text}</span>;
      })}
    </Tag>
  );
}
