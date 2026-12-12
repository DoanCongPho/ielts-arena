import { useEffect, useRef } from 'react';
import './ModeChooser.css';

const LAST_MODE_KEY = 'attempt-mode';

const MODES = [
  {
    key: 'practice',
    title: 'Giao diện IELTS Arena',
    points: ['Giao diện quen thuộc của app, chuyển Part bằng tab', 'Kết quả, giải thích và lưu từ vựng ngay trên trang'],
  },
  {
    key: 'exam',
    title: 'Giao diện thi thật',
    points: ['Giống màn hình thi IELTS trên máy tính', 'Chuyển câu bằng thanh số câu, nộp xong mới xem kết quả'],
  },
];

// ModeChooser asks, once the learner has picked "Luyện tập" (untimed) or
// "Thi" (timed) on a reading or listening test, which screen to take it on:
// the app's own (the practice pages) or one laid out like the
// computer-delivered exam (ExamPage). Both have highlighting and notes. The
// last screen chosen is remembered and has focus the next time, so Enter
// repeats it.
export default function ModeChooser({ open, untimed, title, onChoose, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      const last = read(LAST_MODE_KEY) || 'practice';
      dialog.querySelector(`[data-mode="${last}"]`)?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function choose(mode) {
    try {
      localStorage.setItem(LAST_MODE_KEY, mode);
    } catch {
      // ignore
    }
    onChoose(mode);
  }

  return (
    <dialog
      ref={ref}
      className="mode-chooser"
      aria-labelledby="mode-chooser-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the <dialog> itself.
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="mode-chooser-body">
        <header className="mode-chooser-head">
          <div>
            <h2 id="mode-chooser-title" className="text-h3">
              Chọn giao diện làm bài
            </h2>
            <p className="mode-chooser-test text-body-sm">
              {title && <span>{title} · </span>}
              <strong className={`mode-chooser-timing ${untimed ? '' : 'is-timed'}`}>
                {untimed ? 'Luyện tập · không tính giờ' : 'Thi · có đồng hồ, hết giờ tự nộp'}
              </strong>
            </p>
          </div>
          <button type="button" className="mode-chooser-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </header>

        <div className="mode-chooser-options">
          {MODES.map((m) => (
            <button key={m.key} type="button" data-mode={m.key} className="mode-option" onClick={() => choose(m.key)}>
              <span className={`mode-preview mode-preview-${m.key}`} aria-hidden="true">
                <span className="mode-preview-top" />
                <span className="mode-preview-bar" />
                <span className="mode-preview-cols">
                  <span />
                  <span />
                </span>
                <span className="mode-preview-foot" />
              </span>
              <strong className="mode-option-title">{m.title}</strong>
              <ul className="mode-option-points">
                {m.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
