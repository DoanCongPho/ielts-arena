import { createContext, useMemo, useState } from 'react';

// NotesContext lets every HighlightableText on an attempt page find the
// notes pinned to it ({start, end, id} ranges by text key, for the scope
// on screen) and open one when its text is clicked, without threading
// them through every question control.
export const NotesContext = createContext(null);

// useNotes keeps the learner's notes for a test, as in the real IELTS
// on-screen test: select text, choose "Ghi chú", and a note pinned to that
// text opens in the side panel (NotesPanel) to type in. A note remembers
// the scope (passage or section index) and the text parts it was made on,
// like a highlight (see useTextHighlights' `take`).
//
// Notes last as long as the page: like the answers, they're for this
// attempt (and its review straight after), and are never submitted.
export function useNotes(scope) {
  const [notes, setNotes] = useState([]);
  const [open, setOpen] = useState(false);
  // The note to scroll to and focus when the panel shows it.
  const [focusId, setFocusId] = useState(null);

  // add pins a new, empty note to a selection from useTextHighlights and
  // opens it.
  function add(selection) {
    if (!selection) return;
    const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const note = {
      id,
      scope,
      parts: selection.parts.map(({ key, start, end }) => ({ key, start, end })),
      excerpt: selection.excerpt,
      body: '',
    };
    setNotes((prev) => [...prev, note]);
    setOpen(true);
    setFocusId(id);
  }

  function update(id, body) {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, body } : n)));
  }

  function remove(id) {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  function show(id) {
    setOpen(true);
    setFocusId(id);
  }

  // The ranges the scope on screen renders, by text key.
  const ranges = useMemo(() => {
    const out = {};
    for (const n of notes) {
      if (n.scope !== scope) continue;
      for (const p of n.parts) (out[p.key] ||= []).push({ start: p.start, end: p.end, id: n.id });
    }
    return out;
  }, [notes, scope]);

  return {
    notes,
    open,
    setOpen,
    toggle: () => setOpen((o) => !o),
    focusId,
    clearFocus: () => setFocusId(null),
    add,
    update,
    remove,
    show,
    context: { ranges, show },
  };
}
