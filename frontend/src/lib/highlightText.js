// splitHighlightSegments turns one paragraph's plain text plus a set of
// non-overlapping {start,end} character ranges into an ordered list of
// segments for rendering, marking which ones fall inside a highlight.
export function splitHighlightSegments(text, ranges) {
  if (!ranges || ranges.length === 0) return [{ text, highlighted: false }];
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const segments = [];
  let cursor = 0;
  for (const { start, end } of sorted) {
    if (start > cursor) segments.push({ text: text.slice(cursor, start), highlighted: false });
    segments.push({ text: text.slice(start, end), highlighted: true, start, end });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), highlighted: false });
  return segments;
}

// splitLayeredSegments is splitHighlightSegments with more layers:
// `evidence` ranges (passage text the answer key cites, read-only) and
// `notes` ranges ({start, end, id}: text a note is pinned to). Segments
// break wherever any layer starts or ends. A segment inside a user
// highlight carries the start/end of that whole highlight, so
// click-to-remove still matches the stored range when another layer
// splits it; one inside a note carries that note's id.
export function splitLayeredSegments(text, ranges, evidence, notes = []) {
  const cuts = new Set([0, text.length]);
  for (const r of [...ranges, ...evidence, ...notes]) {
    cuts.add(r.start);
    cuts.add(r.end);
  }
  const points = [...cuts].filter((p) => p >= 0 && p <= text.length).sort((a, b) => a - b);
  const segments = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const owner = ranges.find((r) => r.start <= a && b <= r.end);
    const note = notes.find((r) => r.start <= a && b <= r.end);
    segments.push({
      text: text.slice(a, b),
      highlighted: !!owner,
      evidence: evidence.some((r) => r.start <= a && b <= r.end),
      noteId: note?.id,
      start: owner?.start,
      end: owner?.end,
    });
  }
  return segments;
}

// mergeRanges collapses overlapping/adjacent ranges so re-highlighting over
// an existing highlight (or two highlights that end up touching) doesn't
// produce nested/duplicate <mark> segments.
export function mergeRanges(ranges) {
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const merged = [];
  for (const r of sorted) {
    const last = merged[merged.length - 1];
    if (last && r.start <= last.end) {
      last.end = Math.max(last.end, r.end);
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
}

// offsetIn is how many characters of `container`'s text come before the
// DOM position (node, offset): a plain-text index, even though the
// container may already be split into several text and <mark> nodes by
// earlier highlights. It also takes positions given as an element and a
// child index, which is what browsers report
// when a selection starts or ends between elements (on a <mark>, at the
// edge of a table cell, after a drag past the end of a line).
export function offsetIn(container, node, offset) {
  const r = document.createRange();
  r.selectNodeContents(container);
  try {
    r.setEnd(node, offset);
  } catch {
    return 0;
  }
  return r.toString().length;
}

const WORD_CHAR = /[\p{L}\p{N}'’]/u;

// snapToWords widens [start, end) in `text` so it never cuts a word in two:
// a selection made by dragging rarely starts or stops exactly on a word's
// edge, and half a word highlighted ("s pottery differs from othe") reads
// as a mistake. Space and punctuation at either end are dropped.
export function snapToWords(text, start, end) {
  let a = start;
  let b = end;
  while (a < b && /\s/.test(text[a])) a++;
  while (b > a && /\s/.test(text[b - 1])) b--;
  if (a >= b) return { start: a, end: a };
  while (a > 0 && WORD_CHAR.test(text[a - 1]) && WORD_CHAR.test(text[a])) a--;
  while (b < text.length && WORD_CHAR.test(text[b - 1]) && WORD_CHAR.test(text[b])) b++;
  return { start: a, end: b };
}
