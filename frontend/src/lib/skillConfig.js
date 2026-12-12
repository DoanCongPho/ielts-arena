import { MODE_LABELS, speakingSummary } from './speakingContent';

export const SKILLS = [
  { key: 'reading', label: 'Reading' },
  { key: 'listening', label: 'Listening' },
  { key: 'writing', label: 'Writing' },
  { key: 'speaking', label: 'Speaking' },
];

const SERIES_NAMES = { cambridge: 'Cambridge', actual: 'Đề thi thật', vol: 'VOL' };

// A filter's `query` is sent to GET /api/tests, which filters before it
// paginates — so a filter always sees every matching test, not just the
// ones on the current page.
//
// Filters shared by skills whose tests come from books: "Cambridge" and
// "VOL" (the IELTS Recent Actual Tests volumes) keep that series, "Khác"
// keeps the rest. A filter with `volumes` also offers one pill per volume,
// sent as ?volume=N.
const SERIES_FILTERS = [
  { key: 'all', label: 'Tất cả', query: {} },
  { key: 'cambridge', label: 'Cambridge', query: { series: 'cambridge' } },
  { key: 'vol', label: 'VOL', query: { series: 'vol' }, volumes: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  { key: 'other', label: 'Khác', query: { series: 'none' } },
];

// seriesLabel names the book a test belongs to ("Cambridge 20"), or null
// for a test outside any series. A real exam's volume is the month it was
// sat, as YYYYMM ("Đề thi thật 09/2026").
export function seriesLabel(test) {
  if (!test.series) return null;
  const name = SERIES_NAMES[test.series] || test.series;
  if (test.series === 'actual' && test.volume > 100000) {
    const month = String(test.volume % 100).padStart(2, '0');
    return `${name} ${month}/${Math.floor(test.volume / 100)}`;
  }
  return test.volume ? `${name} ${test.volume}` : name;
}

export const SKILL_CONFIG = {
  writing: {
    label: 'Writing',
    enabled: true,
    colorToken: 'writing',
    attemptPath: (id) => `/practice/writing/${id}`,
    taskFilters: [
      { key: 'all', label: 'Tất cả', query: {} },
      { key: 'task1', label: 'Task 1', query: { task_type: 'task1' } },
      { key: 'task2', label: 'Task 2', query: { task_type: 'task2' } },
    ],
    taskTypeLabel: (taskType) => (taskType === 'task1' ? 'Task 1' : 'Task 2'),
    cardSummary: (content) => content?.prompt,
  },
  reading: {
    label: 'Reading',
    enabled: true,
    colorToken: 'reading',
    attemptPath: (id) => `/practice/reading/${id}`,
    // The exam view (ExamPage), laid out like the computer-delivered test.
    examPath: (id) => `/exam/reading/${id}`,
    taskFilters: SERIES_FILTERS,
    taskTypeLabel: (taskType) => {
      if (taskType.startsWith('passage')) return taskType.replace('passage', 'Passage ');
      if (taskType.startsWith('test')) return taskType.replace('test', 'Test ');
      return taskType;
    },
    // A length-1 test (authored as a standalone passage) shows a short text
    // preview built from its paragraphs, like Writing does; a real
    // multi-passage full test has no single representative snippet, so it
    // shows no preview (tags only).
    cardSummary: (content) => {
      const passages = content?.passages || [];
      if (passages.length !== 1) return null;
      const paragraphs = passages[0].paragraphs || [];
      return paragraphs.map((p) => p.text).join(' ') || null;
    },
  },
  listening: {
    label: 'Listening',
    enabled: true,
    colorToken: 'listening',
    attemptPath: (id) => `/practice/listening/${id}`,
    examPath: (id) => `/exam/listening/${id}`,
    taskFilters: SERIES_FILTERS,
    taskTypeLabel: (taskType) => {
      if (taskType.startsWith('section')) return taskType.replace('section', 'Section ');
      if (taskType.startsWith('test')) return taskType.replace('test', 'Test ');
      return taskType;
    },
    // No short text preview for audio content, regardless of section count
    // — the card relies on tags/thumbnail only.
    cardSummary: () => null,
  },
  speaking: {
    label: 'Speaking',
    enabled: true,
    colorToken: 'speaking',
    attemptPath: (id) => `/practice/speaking/${id}`,
    taskFilters: [
      { key: 'all', label: 'Tất cả', query: {} },
      { key: 'full', label: 'Full test', query: { task_type: 'full' } },
      { key: 'part1', label: 'Part 1', query: { task_type: 'part1' } },
      { key: 'part2', label: 'Part 2', query: { task_type: 'part2' } },
      { key: 'part3', label: 'Part 3', query: { task_type: 'part3' } },
    ],
    taskTypeLabel: (taskType) => MODE_LABELS[taskType] || taskType,
    cardSummary: speakingSummary,
  },
};
