import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { listTests } from '../lib/api';
import { safeParse } from '../lib/safeParse';
import { SKILLS, SKILL_CONFIG, seriesLabel } from '../lib/skillConfig';
import Button from '../components/ui/Button/Button';
import SkillTag from '../components/ui/SkillTag/SkillTag';
import Card from '../components/ui/Card/Card';
import CustomSpeakingList from '../components/CustomSpeakingList/CustomSpeakingList';
import ModeChooser from '../components/ModeChooser/ModeChooser';
import { UNTIMED_QUERY } from '../lib/useAttemptSession';
import { BanhChung, BlossomGarland, DaoFlower, Lantern, LiXi, MaiFlower, Watermelon } from '../components/TetLayer/art';
import { useTetTheme } from '../lib/seasonalTheme';
import './PracticePage.css';

// The ornaments a test card rotates through, by test number.
const CARD_ORNAMENTS = [LiXi, BanhChung, DaoFlower, Lantern, Watermelon, MaiFlower];

export default function SkillTestsPage() {
  const navigate = useNavigate();
  const { skill } = useParams();
  const config = SKILL_CONFIG[skill];
  const { active: tet } = useTetTheme();

  const [taskFilter, setTaskFilter] = useState('all');
  // 0 = every volume of the selected series.
  const [volume, setVolume] = useState(0);
  const [page, setPage] = useState(1);
  const [tests, setTests] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Reading and listening: {test, untimed} while the learner picks the
  // screen to take it on (ModeChooser). The card's two buttons set whether
  // it's timed: "Luyện tập" without the clock, "Thi" with it.
  const [choosing, setChoosing] = useState(null);

  // Reset the task filter whenever the skill changes so a filter key from a
  // different skill's filter set (e.g. "task1" while switching to reading)
  // doesn't linger and hide everything.
  useEffect(() => {
    setTaskFilter('all');
    setVolume(0);
    setPage(1);
  }, [skill]);

  const activeFilter = config?.taskFilters?.find((f) => f.key === taskFilter);
  const filterQuery = JSON.stringify({
    ...(activeFilter?.query || {}),
    ...(activeFilter?.volumes && volume ? { volume } : {}),
  });

  useEffect(() => {
    if (!config?.enabled) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    listTests(skill, page, JSON.parse(filterQuery))
      .then((data) => {
        if (cancelled) return;
        setTests(data.data || []);
        setPagination(data.pagination);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [skill, page, filterQuery, config?.enabled]);

  if (!config || !config.enabled) {
    return <Navigate to="/dashboard" replace />;
  }

  // The API already applied the filter; this page shows what it returned.
  const groups = groupBySeries(tests);

  // Inside a book the test number is what tells cards apart ("Test 3");
  // a Writing test has two cards, so they also name the task.
  function cardLabel(t) {
    if (!t.test_number) return config.taskTypeLabel(t.task_type);
    if (skill === 'writing') return `Test ${t.test_number} · ${config.taskTypeLabel(t.task_type)}`;
    return `Test ${t.test_number}`;
  }

  return (
    <div className="practice-page">
      <div className="practice-top">
        <header className="practice-header">
          <h1 className="text-h1">IELTS Arena</h1>
          <Button variant="secondary" onClick={() => navigate('/dashboard')}>
            ← Dashboard
          </Button>
        </header>

        {tet && <BlossomGarland count={24} className="practice-garland" />}

        <nav className="skill-tabs">
          {SKILLS.map((s) => {
            const sConfig = SKILL_CONFIG[s.key];
            return (
              <button
                key={s.key}
                className={
                  `skill-tab ${s.key === skill ? 'active' : ''}` +
                  (!sConfig?.enabled ? ' skill-tab-coming-soon' : '')
                }
                disabled={!sConfig?.enabled}
                title={!sConfig?.enabled ? 'Sắp ra mắt' : undefined}
                onClick={() => navigate(`/practice/${s.key}`)}
              >
                {s.label}
                {sConfig?.comingSoon && <span className="skill-tab-badge text-label">Soon</span>}
              </button>
            );
          })}
        </nav>

        <div className="task-filters">
          {config.taskFilters.map((f) => (
            <button
              key={f.key}
              className={`task-filter-pill ${taskFilter === f.key ? 'active' : ''}`}
              onClick={() => {
                setTaskFilter(f.key);
                setVolume(0);
                setPage(1);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {activeFilter?.volumes && (
          <div className="task-filters volume-filters">
            {[0, ...activeFilter.volumes].map((v) => (
              <button
                key={v}
                className={`task-filter-pill ${volume === v ? 'active' : ''}`}
                onClick={() => {
                  setVolume(v);
                  setPage(1);
                }}
              >
                {v ? `${activeFilter.label} ${v}` : `Tất cả ${activeFilter.label}`}
              </button>
            ))}
          </div>
        )}
      </div>

      {skill === 'speaking' && <CustomSpeakingList />}

      {loading && <p className="practice-status">Đang tải đề...</p>}
      {error && <p className="practice-status practice-error">{error}</p>}

      {!loading && !error && tests.length === 0 && (
        <p className="practice-status">Chưa có đề nào cho bộ lọc này.</p>
      )}

      {groups.map((g) => (
        <section key={g.key} className="test-group">
          {g.label && (
            <h2 className="test-group-title text-h3">
              {tet && <DaoFlower size={26} />}
              {g.label}
            </h2>
          )}
          <div className="test-grid">
            {g.tests.map((t, i) => {
              const content = safeParse(t.content_data);
              const summary = config.cardSummary(content);
              const Ornament = CARD_ORNAMENTS[(t.test_number || i) % CARD_ORNAMENTS.length];
              return (
                <Card
                  key={t.id}
                  padding="compact"
                  className="test-card"
                  onClick={() =>
                    config.examPath ? setChoosing({ test: t, untimed: true }) : navigate(config.attemptPath(t.id))
                  }
                >
                  {tet && (
                    <span className="test-card-ornament" aria-hidden="true">
                      <Ornament size={Ornament === Lantern ? 30 : config.examPath ? 46 : 68} />
                    </span>
                  )}
                  {t.thumbnail_url && (
                    <div className="test-card-media">
                      <img className="test-card-thumb" src={t.thumbnail_url} alt="" />
                      <span className="test-card-xp-chip text-data-sm">+{t.xp_gain} XP</span>
                      <span className="test-card-section-tag">
                        <SkillTag skill={skill}>{cardLabel(t)}</SkillTag>
                      </span>
                    </div>
                  )}
                  <div className="test-card-body">
                    {!t.thumbnail_url && (
                      <div className="test-card-tags">
                        <SkillTag skill={skill}>{cardLabel(t)}</SkillTag>
                        {content?.image_url && (
                          <span className="test-tag-neutral text-label">Có biểu đồ</span>
                        )}
                        <span className="test-card-xp-chip text-data-sm">+{t.xp_gain} XP</span>
                      </div>
                    )}
                    {summary && <p className="test-card-prompt text-body-sm">{summary}</p>}
                    {t.thumbnail_url && content?.image_url && (
                      <p className="test-card-subtitle text-body-sm">• Có biểu đồ</p>
                    )}
                    {config.examPath && (
                      <div className="test-card-modes">
                        <Button
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            setChoosing({ test: t, untimed: true });
                          }}
                        >
                          Luyện tập
                          <span className="test-card-mode-note">Không tính giờ</span>
                        </Button>
                        <Button
                          variant="primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            setChoosing({ test: t, untimed: false });
                          }}
                        >
                          Thi
                          <span className="test-card-mode-note">Có đồng hồ</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ))}

      {pagination && (
        <div className="practice-pagination">
          <Button variant="secondary" disabled={!pagination.has_prev} onClick={() => setPage((p) => p - 1)}>
            ← Trước
          </Button>
          <span className="text-data-sm">
            Trang {pagination.page} / {pagination.total_pages || 1}
          </span>
          <Button variant="secondary" disabled={!pagination.has_next} onClick={() => setPage((p) => p + 1)}>
            Sau →
          </Button>
        </div>
      )}

      <ModeChooser
        open={!!choosing}
        untimed={choosing?.untimed}
        title={choosing && [seriesLabel(choosing.test), cardLabel(choosing.test)].filter(Boolean).join(' · ')}
        onClose={() => setChoosing(null)}
        onChoose={(mode) => {
          const { test, untimed } = choosing;
          const path = mode === 'exam' ? config.examPath(test.id) : config.attemptPath(test.id);
          navigate(untimed ? `${path}?${UNTIMED_QUERY}` : path);
        }}
      />
    </div>
  );
}

// groupBySeries splits tests (already ordered by the API: books first, then
// the rest) into one group per book, keeping that order. Tests outside any
// series form a trailing "Khác" group — unlabelled when nothing on the page
// belongs to a series, so skills without books look as before.
function groupBySeries(tests) {
  const groups = [];
  const byKey = new Map();
  for (const t of tests) {
    const key = t.series ? `${t.series}-${t.volume}` : 'other';
    let g = byKey.get(key);
    if (!g) {
      g = { key, label: seriesLabel(t) || 'Khác', tests: [] };
      byKey.set(key, g);
      groups.push(g);
    }
    g.tests.push(t);
  }
  if (groups.length === 1 && groups[0].key === 'other') groups[0].label = null;
  return groups;
}
