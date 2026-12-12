import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getTest, submitAnswer, waitForGrading } from '../lib/api';
import { answeredDetail, cleanAnswers, flattenQuestions, isAnswered, questionNumberLabel } from '../lib/answerUtils';
import { safeParse } from '../lib/safeParse';
import { LISTENING_CHECK_SECONDS, useCountdown, useElapsed, useLeaveGuard, useUntimed } from '../lib/useAttemptSession';
import { useTextHighlights } from '../lib/useTextHighlights';
import { NotesContext, useNotes } from '../lib/useNotes';
import { totalSeconds } from '../lib/listeningAudio';
import { SKILL_CONFIG, seriesLabel } from '../lib/skillConfig';
import QuestionList from '../components/QuestionList/QuestionList';
import HighlightableText from '../components/HighlightableText/HighlightableText';
import HighlightToolbar from '../components/HighlightToolbar/HighlightToolbar';
import NotesPanel from '../components/NotesPanel/NotesPanel';
import ListeningExamPlayer from '../components/ListeningExamPlayer/ListeningExamPlayer';
import ConfirmDialog from '../components/ui/ConfirmDialog/ConfirmDialog';
import './ExamPage.css';

// A full reading test (three passages) gets the real hour; a shorter one
// 20 minutes a passage.
function readingSeconds(passages) {
  return passages >= 3 ? 60 * 60 : Math.max(1, passages) * 20 * 60;
}

// ExamPage is the "giao diện thi thật": a reading or listening test laid
// out like the computer-delivered IELTS — a plain white screen with the
// time left at the top, the part's instructions under it, the passage and
// its questions side by side with a divider to drag (reading), and along
// the bottom every part, its question numbers (answered ones underlined)
// and the button that hands the test in. Text can be highlighted or noted
// anywhere (useTextHighlights, useNotes), as in the practice pages.
//
// Nothing is marked until it's handed in; then the learner goes to the
// graded submission (SubmissionDetailPage) for the answers and review.
export default function ExamPage() {
  const { skill, testId } = useParams();
  const navigate = useNavigate();
  const isListening = skill === 'listening';

  const [test, setTest] = useState(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const [answers, setAnswers] = useState({});
  // The question the learner is on: boxed in the bottom bar, and where
  // the arrows move from.
  const [current, setCurrent] = useState(null);
  const [pendingScroll, setPendingScroll] = useState(null);
  const [started, setStarted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [doneId, setDoneId] = useState(null);
  // The passage's share of the width, in percent (reading).
  const [split, setSplit] = useState(50);
  // Questions bookmarked to come back to (marked in the bottom bar).
  const [flags, setFlags] = useState(() => new Set());
  // The eye in the notes panel: underline noted text or not.
  const [noteMarks, setNoteMarks] = useState(true);
  const [online, setOnline] = useState(() => navigator.onLine);
  const splitRef = useRef(null);
  const questionsRef = useRef(null);

  useEffect(() => {
    getTest(testId)
      .then(setTest)
      .catch((err) => setError(err.message));
  }, [testId]);

  const content = safeParse(test?.content_data);
  const units = (isListening ? content?.sections : content?.passages) || [];
  const allQuestions = units.flatMap((u, i) =>
    flattenQuestions(u.question_groups)
      .sort((a, b) => a.question_order - b.question_order)
      .map((q) => ({ ...q, unit: i })),
  );

  const inProgress = !!test && !doneId;
  const allowance = isListening ? totalSeconds(content) + LISTENING_CHECK_SECONDS : readingSeconds(units.length);
  const untimed = useUntimed();
  const remaining = useCountdown(allowance, inProgress && started && !untimed, handleTimeUp);
  const elapsed = useElapsed(inProgress && started && untimed);
  const { requestLeave, leaveDialog } = useLeaveGuard(inProgress, {
    backTo: `/practice/${skill}`,
    detail: answeredDetail(units, answers),
  });
  const highlight = useTextHighlights(active);
  const notes = useNotes(active);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  // Once handed in, the guard is off (inProgress is false) and the graded
  // submission takes over.
  useEffect(() => {
    if (doneId) navigate(`/submissions/${doneId}`, { replace: true });
  }, [doneId, navigate]);

  // After a jump to a question in another part, its element only exists
  // once that part has rendered.
  useEffect(() => {
    if (pendingScroll == null) return;
    const el = document.getElementById(`question-${pendingScroll}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const field = el.matches('input') ? el : el.querySelector('input:not([disabled])');
    field?.focus({ preventScroll: true });
    setPendingScroll(null);
  }, [pendingScroll, active]);

  function jump(order) {
    const q = allQuestions.find((x) => x.question_order === order);
    if (!q) return;
    setActive(q.unit);
    setCurrent(order);
    setPendingScroll(order);
  }

  function openPart(i) {
    setActive(i);
    setCurrent(allQuestions.find((q) => q.unit === i)?.question_order ?? null);
    questionsRef.current?.scrollTo({ top: 0 });
  }

  function step(delta) {
    const at = allQuestions.findIndex((q) => q.question_order === current);
    const from = at === -1 ? allQuestions.findIndex((q) => q.unit === active) - (delta > 0 ? 1 : 0) : at;
    const next = allQuestions[from + delta];
    if (next) jump(next.question_order);
  }

  // Working in a question (typing, picking, dragging) makes it the current
  // one.
  function trackCurrent(e) {
    const el = e.target.closest?.('[id^="question-"]');
    const order = el && Number(el.id.slice('question-'.length));
    if (order) setCurrent(order);
  }

  function toggleFlag() {
    const order = current ?? allQuestions.find((q) => q.unit === active)?.question_order;
    if (order == null) return;
    setFlags((prev) => {
      const next = new Set(prev);
      if (next.has(order)) next.delete(order);
      else next.add(order);
      return next;
    });
  }

  function handleAnswerChange(order, value) {
    setAnswers((prev) => ({ ...prev, [order]: value }));
  }

  function handleTimeUp() {
    if (!submitting) handleSubmit();
  }

  async function handleSubmit() {
    setConfirming(false);
    setSubmitting(true);
    setError('');
    try {
      const queued = await submitAnswer(Number(testId), {
        answers: cleanAnswers(answers),
      });
      // Reading and listening are marked by the key in moments; the
      // submission page shows the result, or a failure, either way.
      await waitForGrading(queued.id).catch(() => null);
      setDoneId(queued.id);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  function startDrag(e) {
    e.preventDefault();
    const box = splitRef.current?.getBoundingClientRect();
    if (!box) return;
    function move(ev) {
      const pct = ((ev.clientX - box.left) / box.width) * 100;
      setSplit(Math.min(75, Math.max(25, pct)));
    }
    function up() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  if (!test) {
    return (
      <div className="exam-page exam-page-loading">
        <p className={error ? 'exam-error' : ''}>{error || 'Đang tải đề...'}</p>
      </div>
    );
  }

  const unit = units[active];
  const unitQuestions = allQuestions.filter((q) => q.unit === active);
  const first = unitQuestions[0];
  const last = unitQuestions[unitQuestions.length - 1];
  const range = first ? `${first.question_order}–${last.question_order + (last.span || 1) - 1}` : '';
  const title = [seriesLabel(test), SKILL_CONFIG[skill]?.taskTypeLabel(test.task_type)].filter(Boolean).join(' · ');
  const atStart =
    allQuestions[0]?.question_order === (current ?? allQuestions.find((q) => q.unit === active)?.question_order);
  const atEnd = allQuestions[allQuestions.length - 1]?.question_order === current;
  const flagTarget = current ?? first?.question_order;
  const flagged = flags.has(flagTarget);

  const questions = (
    <div className="exam-questions-wrap">
      <section
        ref={questionsRef}
        className="exam-pane exam-questions"
        onFocusCapture={trackCurrent}
        onClickCapture={trackCurrent}
      >
        <QuestionList
          groups={unit?.question_groups || []}
          answers={answers}
          onChange={handleAnswerChange}
          disabled={submitting || (isListening && !started)}
          highlights={highlight.ranges}
          onHighlightRemove={highlight.remove}
          skill={skill}
        />
      </section>
      <button
        type="button"
        className={`exam-bookmark ${flagged ? 'exam-bookmark-on' : ''}`}
        onClick={toggleFlag}
        aria-pressed={flagged}
        aria-label={`${flagged ? 'Bỏ đánh dấu' : 'Đánh dấu'} câu ${flagTarget ?? ''} để xem lại`}
        title={`${flagged ? 'Bỏ đánh dấu' : 'Đánh dấu'} câu ${flagTarget ?? ''} để xem lại`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill={flagged ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M6 3h12v18l-6-4.5L6 21V3z" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );

  return (
    <div className={`exam-page ${notes.open ? 'with-notes-panel' : ''} ${noteMarks ? '' : 'exam-hide-note-marks'}`}>
      <header className="exam-top">
        <button
          type="button"
          className="exam-brand"
          onClick={requestLeave}
          aria-label="Thoát bài thi"
          title="Thoát bài thi"
        >
          <span className="exam-brand-name">
            IELTS<b>Arena</b>
          </span>
          <span className="exam-brand-sub">Computer-delivered test</span>
        </button>
        <div className="exam-title">
          <strong>{title || (isListening ? 'Listening' : 'Reading')}</strong>
          {untimed ? (
            <span title="Không tính giờ">Untimed · {timeSpent(elapsed)} spent</span>
          ) : (
            <span className={remaining <= 5 * 60 && started ? 'exam-time-low' : ''} aria-live="polite">
              {timeLeft(remaining)}
            </span>
          )}
        </div>
        <div className="exam-top-actions">
          <span
            className={`exam-icon ${online ? '' : 'exam-icon-off'}`}
            title={online ? 'Đã kết nối' : 'Mất kết nối mạng'}
            role="img"
            aria-label={online ? 'Đã kết nối' : 'Mất kết nối mạng'}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M2 8.5a15 15 0 0 1 20 0" />
              <path d="M5.5 12.3a10 10 0 0 1 13 0" />
              <path d="M9 16a5 5 0 0 1 6 0" />
              <circle cx="12" cy="19.5" r="1.2" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span className="exam-icon" aria-hidden="true">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z" />
              <path d="M10 20.5a2 2 0 0 0 4 0" />
            </svg>
          </span>
          <button
            type="button"
            className={`exam-icon exam-menu ${notes.open ? 'exam-menu-open' : ''}`}
            onClick={notes.toggle}
            aria-pressed={notes.open}
            aria-label={notes.open ? 'Ẩn ghi chú' : `Ghi chú (${notes.notes.length})`}
            title={notes.open ? 'Ẩn ghi chú' : 'Ghi chú'}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {notes.open ? (
                <>
                  <path d="M4 6h16M4 12h10M4 18h16" />
                </>
              ) : (
                <path d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
            {notes.notes.length > 0 && !notes.open && <span className="exam-menu-dot" aria-hidden="true" />}
          </button>
        </div>
      </header>

      {isListening && (
        // One player for the whole test, so playback never restarts; before
        // the start it's the intro card in the middle of the screen.
        <div className={started ? 'exam-audio-strip' : 'exam-start-overlay'}>
          <div className={started ? '' : 'exam-start-card'}>
            {!started && <ExamRules listening untimed={untimed} />}
            <ListeningExamPlayer content={content} started={started} onStart={() => setStarted(true)} />
          </div>
        </div>
      )}
      {!isListening && !started && (
        <div className="exam-start-overlay">
          <div className="exam-start-card">
            <ExamRules minutes={Math.round(allowance / 60)} passages={units.length} untimed={untimed} />
            <button type="button" className="exam-start-button" onClick={() => setStarted(true)}>
              Bắt đầu làm bài
            </button>
          </div>
        </div>
      )}

      <div className="exam-part-bar">
        <strong>Part {active + 1}</strong>
        <span>
          {isListening ? 'Listen and answer questions' : 'Read the text and answer questions'} {range}.
        </span>
      </div>

      <NotesContext.Provider value={notes.context}>
        <main className="exam-main" {...highlight.areaProps}>
          {isListening ? (
            questions
          ) : (
            <div
              className="exam-split"
              ref={splitRef}
              style={{
                gridTemplateColumns: `${split}fr 14px ${100 - split}fr`,
              }}
            >
              <section className="exam-pane exam-passage">
                {unit?.title && <h2 className="exam-passage-title">{unit.title}</h2>}
                {(unit?.paragraphs || []).map((p, pi) => {
                  const key = `p-${pi}`;
                  return (
                    <p key={`${active}-${pi}`}>
                      {p.label && <strong className="exam-paragraph-label">{p.label} </strong>}
                      <HighlightableText
                        id={key}
                        text={p.text}
                        ranges={highlight.ranges[key]}
                        onRemoveRange={highlight.remove}
                      />
                    </p>
                  );
                })}
              </section>
              <div
                className="exam-divider"
                role="separator"
                aria-orientation="vertical"
                aria-label="Kéo để đổi độ rộng"
                onPointerDown={startDrag}
              >
                <span aria-hidden="true">↔</span>
              </div>
              {questions}
            </div>
          )}

          <div className="exam-arrows">
            <button type="button" onClick={() => step(-1)} disabled={atStart} aria-label="Câu trước" title="Câu trước">
              ←
            </button>
            <button type="button" onClick={() => step(1)} disabled={atEnd} aria-label="Câu sau" title="Câu sau">
              →
            </button>
          </div>
        </main>
      </NotesContext.Provider>

      <footer className="exam-nav" aria-label="Các câu hỏi">
        <div className="exam-nav-parts">
          {units.map((u, i) => {
            const qs = allQuestions.filter((q) => q.unit === i);
            // Counted in marks, like the score ("choose TWO" is two).
            const total = qs.reduce((n, q) => n + (q.span || 1), 0);
            const done = qs.reduce((n, q) => {
              const a = answers[q.question_order];
              return n + (isAnswered(a) ? (Array.isArray(a) ? Math.min(a.length, q.span || 1) : 1) : 0);
            }, 0);
            if (i !== active) {
              return (
                <button key={i} type="button" className="exam-nav-part" onClick={() => openPart(i)}>
                  <strong>Part {i + 1}</strong>
                  <span>
                    {done} of {total}
                  </span>
                </button>
              );
            }
            return (
              <div key={i} className="exam-nav-part exam-nav-part-active">
                <strong>Part {i + 1}</strong>
                <div className="exam-nav-numbers">
                  {qs.map((q) => (
                    <button
                      key={q.question_order}
                      type="button"
                      className={`exam-nav-number ${isAnswered(answers[q.question_order]) ? 'exam-nav-answered' : ''} ${
                        q.question_order === current ? 'exam-nav-current' : ''
                      } ${flags.has(q.question_order) ? 'exam-nav-flagged' : ''}`}
                      onClick={() => jump(q.question_order)}
                      aria-label={`Câu ${questionNumberLabel(q.question_order, q.span)}${isAnswered(answers[q.question_order]) ? ', đã trả lời' : ''}`}
                    >
                      {questionNumberLabel(q.question_order, q.span)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          className="exam-submit"
          onClick={() => setConfirming(true)}
          disabled={submitting}
          aria-label="Nộp bài"
          title="Nộp bài"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </footer>

      <HighlightToolbar
        selection={highlight.selection}
        onApply={highlight.apply}
        onNote={() => notes.add(highlight.take())}
        toolbarRef={highlight.toolbarRef}
        label="Highlight"
        noteLabel="Note"
      />

      {notes.open && (
        <NotesPanel
          title="Note"
          deleteLabel="Delete"
          placeholder=""
          marksShown={noteMarks}
          onToggleMarks={() => setNoteMarks((v) => !v)}
          notes={notes.notes}
          labelFor={(i) => `Part ${i + 1}`}
          onChange={notes.update}
          onDelete={notes.remove}
          onClose={() => notes.setOpen(false)}
          onGo={(n) => openPart(n.scope)}
          focusId={notes.focusId}
          onFocused={notes.clearFocus}
        />
      )}

      <ConfirmDialog
        open={confirming}
        title="Nộp bài?"
        confirmLabel="Nộp bài"
        cancelLabel="Làm tiếp"
        onConfirm={handleSubmit}
        onCancel={() => setConfirming(false)}
      >
        {answeredDetail(units, answers) || 'Bạn chưa trả lời câu nào.'} Sau khi nộp sẽ không sửa được đáp án.
      </ConfirmDialog>

      {submitting && (
        <div className="exam-start-overlay" role="status">
          <div className="exam-start-card exam-submitting">Đang nộp bài và chấm điểm...</div>
        </div>
      )}
      {error && <p className="exam-error exam-error-toast">{error}</p>}

      {leaveDialog}
    </div>
  );
}

// timeSpent is the untimed header's clock: minutes and seconds so far.
function timeSpent(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

// timeLeft reads the clock the way the exam screen does: in minutes, and
// in seconds for the last one.
function timeLeft(seconds) {
  if (seconds >= 60) {
    const m = Math.ceil(seconds / 60);
    return `${m} ${m === 1 ? 'minute' : 'minutes'} remaining`;
  }
  return `${seconds} ${seconds === 1 ? 'second' : 'seconds'} remaining`;
}

function ExamRules({ listening, minutes, passages, untimed }) {
  return (
    <div className="exam-rules">
      <h2>{listening ? 'IELTS Listening' : 'IELTS Reading'} · Thi thật</h2>
      <ul>
        {listening ? (
          <>
            <li>Bài nghe phát liên tục một lần, không tạm dừng hay tua lại.</li>
            <li>
              {untimed
                ? 'Không tính giờ: bài không tự nộp, làm xong bấm nộp.'
                : 'Đồng hồ chạy từ lúc bắt đầu nghe; hết giờ bài tự nộp.'}
            </li>
          </>
        ) : (
          <>
            <li>
              {untimed
                ? `${passages} passage · không tính giờ: bài không tự nộp, làm xong bấm nộp.`
                : `${passages} passage · ${minutes} phút. Đồng hồ chạy từ lúc bấm bắt đầu; hết giờ bài tự nộp.`}
            </li>
            <li>Kéo thanh ↔ ở giữa để đổi độ rộng bài đọc và câu hỏi.</li>
          </>
        )}
        <li>Bôi đen chữ để tô đậm hoặc ghi chú. Bấm số câu ở dưới cùng để chuyển câu.</li>
        <li>Kết quả và giải thích chỉ hiện sau khi nộp bài (nút ✓ góc dưới bên phải).</li>
      </ul>
    </div>
  );
}
