// isAnswered reports whether a live-mode answer value (a plain string for
// single-answer question types, or an array for multiple-choice-multi) has
// actually been filled in.
export function isAnswered(value) {
  if (Array.isArray(value)) return value.length > 0;
  return (value || '').toString().trim() !== '';
}

// questionSpan mirrors the backend's questionSpan (autograde.go): a
// multiple-choice-multi question covers select_count consecutive question
// numbers and is worth that many marks ("Questions 23-24: choose TWO"), with
// question_order as the first of them. Everything else covers one.
export function questionSpan(group) {
  return group.question_type === 'multiple-choice-multi' && group.select_count > 1 ? group.select_count : 1;
}

// questionNumberLabel renders a question's number, as a range when it spans
// several ("23-24").
export function questionNumberLabel(order, span = 1) {
  return span > 1 ? `${order}-${order + span - 1}` : String(order);
}

// flattenQuestions lists every question across groups in document order,
// tagging each with its `span` so group-less consumers (the nav bar) can
// number and count them by marks.
export function flattenQuestions(groups) {
  return (groups || []).flatMap((g) => g.questions.map((q) => ({ ...q, span: questionSpan(g) })));
}

// answeredDetail says how far an attempt has got ("Bạn đã làm 12/40
// câu."), counted in marks like QuestionNavBar, for the leave dialog.
// `units` are passages or sections; null before anything is answered.
export function answeredDetail(units, answers) {
  const questions = (units || []).flatMap((u) => flattenQuestions(u.question_groups));
  let total = 0;
  let done = 0;
  for (const q of questions) {
    const span = q.span || 1;
    total += span;
    const a = answers?.[q.question_order];
    if (isAnswered(a)) done += Array.isArray(a) ? Math.min(a.length, span) : 1;
  }
  return done ? `Bạn đã làm ${done}/${total} câu.` : null;
}

// Control and zero-width characters (\p{Cc}, \p{Cf}). Vietnamese IMEs can
// slip a backspace (U+0008) into a text input: invisible on screen, but it
// would show up as a stray box in the review.
const INVISIBLE = /[\p{Cc}\p{Cf}]/gu;

// cleanAnswers strips invisible characters and surrounding spaces from
// every typed answer before it's submitted. Values are strings, or arrays
// of option keys for multiple-choice-multi.
export function cleanAnswers(answers) {
  const clean = (v) => (typeof v === 'string' ? v.replace(INVISIBLE, '').trim() : v);
  return Object.fromEntries(
    Object.entries(answers || {}).map(([k, v]) => [k, Array.isArray(v) ? v.map(clean) : clean(v)]),
  );
}
