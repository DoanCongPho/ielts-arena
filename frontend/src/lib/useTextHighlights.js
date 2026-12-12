import { useEffect, useMemo, useRef, useState } from 'react';
import { mergeRanges, offsetIn, snapToWords } from './highlightText';
import { collectWords } from './vocab';

// useTextHighlights is the attempt pages' highlighter, like the one in the
// real IELTS on-screen test: select text anywhere inside the area (spread
// areaProps onto it) and a floating menu (HighlightToolbar, given
// `selection`, `apply` and `toolbarRef`) marks it; clicking a mark
// removes it. A selection may run across several texts (a question into
// its options, a table row past its blanks): each gets its own part, and
// every part is widened to whole words. Highlights are kept per `scope` — the active passage or
// section — then by the id of the HighlightableText they're in (see its
// data-highlight-key), so `ranges` is what the current scope's texts
// render. Never submitted.
//
// A review passes `storageKey`: its highlights are then kept in the
// browser for that test, and `words` lists them across every passage or
// section, with their sentence, as the learner's vocabulary (VocabPanel).
export function useTextHighlights(scope, { storageKey } = {}) {
  const areaRef = useRef(null);
  const toolbarRef = useRef(null);
  const [highlights, setHighlights] = useState({});
  // The full text of each highlighted element, by scope and key, so the
  // words can be read back while their passage isn't on screen.
  const [texts, setTexts] = useState({});
  const [selection, setSelection] = useState(null);

  useEffect(() => {
    setSelection(null);
  }, [scope]);

  // A review starts from what was kept for its test: the highlights made
  // while taking the test were for finding answers, not words to learn,
  // so they don't carry over into the vocabulary list.
  useEffect(() => {
    if (!storageKey) return;
    const saved = readStore(storageKey);
    setHighlights(saved?.highlights || {});
    setTexts(saved?.texts || {});
  }, [storageKey]);

  useEffect(() => {
    if (storageKey) writeStore(storageKey, { highlights, texts });
  }, [storageKey, highlights, texts]);

  useEffect(() => {
    function handleDocMouseDown(e) {
      if (toolbarRef.current?.contains(e.target)) return;
      if (areaRef.current?.contains(e.target)) return;
      setSelection(null);
    }
    document.addEventListener('mousedown', handleDocMouseDown);
    return () => document.removeEventListener('mousedown', handleDocMouseDown);
  }, []);

  // On mouseup, every text element (data-highlight-key) the selection
  // touches gets a part, with offsets relative to that element, so
  // distinct elements never share one bucket of character ranges.
  function onMouseUp() {
    const parts = selectedParts(areaRef.current);
    if (!parts) {
      setSelection(null);
      return;
    }
    const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
    setSelection({
      parts,
      excerpt: parts.map((p) => p.text.slice(p.start, p.end)).join(' … '),
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  }

  function clear() {
    window.getSelection()?.removeAllRanges();
    setSelection(null);
  }

  function apply() {
    if (!selection) return;
    const { parts } = selection;
    setHighlights((prev) => {
      const scoped = { ...(prev[scope] || {}) };
      for (const { key, start, end } of parts) {
        scoped[key] = mergeRanges([...(scoped[key] || []), { start, end }]);
      }
      return { ...prev, [scope]: scoped };
    });
    setTexts((prev) => {
      const scoped = { ...(prev[scope] || {}) };
      for (const { key, text } of parts) scoped[key] = text;
      return { ...prev, [scope]: scoped };
    });
    clear();
  }

  // take hands the selection to something else (a note) and clears it.
  function take() {
    const s = selection;
    clear();
    return s;
  }

  // removeAt drops highlights by where they are: [{scope, key, start, end}].
  function removeAt(spots) {
    setHighlights((prev) => {
      const next = { ...prev };
      for (const { scope: s, key, start, end } of spots) {
        next[s] = { ...(next[s] || {}) };
        next[s][key] = (next[s][key] || []).filter((r) => !(r.start === start && r.end === end));
      }
      return next;
    });
  }

  const words = useMemo(() => collectWords(highlights, texts), [highlights, texts]);

  return {
    areaProps: { ref: areaRef, onMouseUp },
    ranges: highlights[scope] || {},
    remove: (key, start, end) => removeAt([{ scope, key, start, end }]),
    words,
    removeWord: (w) => removeAt(w.at),
    selection,
    apply,
    take,
    toolbarRef,
  };
}

// selectedParts turns the page's selection into one {key, text, start, end}
// per highlightable text it covers inside `area`, each widened to whole
// words, or null when nothing highlightable is selected.
function selectedParts(area) {
  const sel = window.getSelection();
  if (!area || !sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const parts = [];
  for (const el of area.querySelectorAll('[data-highlight-key]')) {
    if (!range.intersectsNode(el)) continue;
    const text = el.textContent;
    const from = el.contains(range.startContainer) ? offsetIn(el, range.startContainer, range.startOffset) : 0;
    const to = el.contains(range.endContainer) ? offsetIn(el, range.endContainer, range.endOffset) : text.length;
    const { start, end } = snapToWords(text, Math.min(from, to), Math.max(from, to));
    if (end > start) parts.push({ key: el.dataset.highlightKey, text, start, end });
  }
  return parts.length ? parts : null;
}

// The browser may refuse storage (private mode, blocked site data); the
// highlights then just last the visit.
function readStore(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}
