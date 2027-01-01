import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';

const SUBJECT_ORDER = ['quant', 'di', 'reasoning', 'verbal', 'coding', 'review'];
const STATUS_OPTIONS = ['Not started', 'Learning', 'Attempted', 'Solved', 'Revisit'];

function formatSec(sec) {
  if (sec === null || sec === undefined) return '';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function Today() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [plans, setPlans] = useState([]);
  const [selectedDay, setSelectedDay] = useState(
    Number(searchParams.get('day')) || 1
  );
  const [planDetail, setPlanDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timerTaskId, setTimerTaskId] = useState(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: '', minutes: 10 });

  useEffect(() => {
    api
      .getPlans()
      .then((res) => {
        setPlans(res.plans || []);
        if (!searchParams.get('day') && res.plans?.length) {
          const todayMatch = res.plans.find((p) => p.planDate === res.today);
          setSelectedDay(todayMatch ? todayMatch.dayNumber : res.plans[0].dayNumber);
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  const loadDay = (day) => {
    setLoading(true);
    setError('');
    api
      .getPlan(day)
      .then((res) => setPlanDetail(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (selectedDay) loadDay(selectedDay);
  }, [selectedDay]);

  useEffect(() => {
    if (!timerTaskId) return undefined;
    const id = setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [timerTaskId]);

  const grouped = useMemo(() => {
    const map = new Map(SUBJECT_ORDER.map((s) => [s, []]));
    for (const t of planDetail?.tasks || []) {
      const list = map.get(t.subject) || [];
      list.push(t);
      map.set(t.subject, list);
    }
    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [planDetail]);

  const resumeTask = useMemo(() => {
    return (planDetail?.tasks || []).find((t) => t.progress.status !== 'Solved');
  }, [planDetail]);

  const updateProgress = async (task, patch) => {
    try {
      const res = await api.updateTaskProgress(task._id, patch);
      setPlanDetail((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t._id === task._id ? { ...t, progress: res.progress } : t
        ),
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  const stopTimerAndSave = async (task) => {
    const addedMinutes = Math.max(1, Math.round(timerSeconds / 60));
    setTimerTaskId(null);
    setTimerSeconds(0);
    await updateProgress(task, {
      actualMinutes: (task.progress.actualMinutes || 0) + addedMinutes,
    });
  };

  const moveTask = async (task, direction) => {
    const tasks = [...(planDetail?.tasks || [])];
    const idx = tasks.findIndex((t) => t._id === task._id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= tasks.length) return;
    [tasks[idx], tasks[swapIdx]] = [tasks[swapIdx], tasks[idx]];
    try {
      const res = await api.updatePlan(selectedDay, {
        orderedTaskKeys: tasks.map((t) => t.taskKey),
      });
      setPlanDetail(res);
    } catch (err) {
      setError(err.message);
    }
  };

  const saveEdit = async (task) => {
    try {
      await api.updateTaskMeta(task._id, {
        title: editDraft.title,
        minutes: Number(editDraft.minutes),
      });
      setEditingTaskId(null);
      loadDay(selectedDay);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>
            Today{planDetail?.plan ? ` — Day ${planDetail.plan.dayNumber}` : ''}
          </h1>
          <p className="page-subtitle">
            {planDetail?.plan
              ? `${planDetail.plan.planDate} | ${planDetail.plan.title}`
              : 'Select a day to study'}
          </p>
        </div>
        <div className="row">
          <label htmlFor="day-select" className="page-subtitle">
            Day:
          </label>
          <select
            id="day-select"
            className="select"
            style={{ width: 'auto' }}
            value={selectedDay}
            onChange={(e) => {
              const d = Number(e.target.value);
              setSelectedDay(d);
              setSearchParams({ day: String(d) });
            }}
          >
            {plans.map((p) => (
              <option key={p.dayNumber} value={p.dayNumber}>
                Day {p.dayNumber} ({p.planDate}) — {p.completedTasks}/{p.totalTasks}
              </option>
            ))}
          </select>
          {resumeTask ? (
            <a className="btn btn-primary" href={`#task-${resumeTask.taskKey}`}>
              Resume next
            </a>
          ) : null}
        </div>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading ? (
        <div className="card">Loading tasks...</div>
      ) : grouped.length === 0 ? (
        <div className="empty-state">
          No tasks found for Day {selectedDay}. Import a plan on Import / Export.
        </div>
      ) : (
        grouped.map(([subject, tasks]) => (
          <section key={subject} className="stack">
            <h2 className="card-title" style={{ textTransform: 'capitalize' }}>
              {subject} ({tasks.filter((t) => t.progress.status === 'Solved').length}/
              {tasks.length})
            </h2>
            {tasks.map((task) => {
              const isTiming = timerTaskId === task._id;
              const isEditing = editingTaskId === task._id;
              return (
                <div
                  key={task._id}
                  id={`task-${task.taskKey}`}
                  className="task-item stack"
                >
                  <div className="row-between">
                    <div style={{ flex: 1, minWidth: 220 }}>
                      {isEditing ? (
                        <div className="row">
                          <input
                            className="input"
                            value={editDraft.title}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, title: e.target.value }))
                            }
                          />
                          <input
                            className="input"
                            type="number"
                            style={{ width: 90 }}
                            value={editDraft.minutes}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                minutes: e.target.value,
                              }))
                            }
                          />
                          <button
                            className="btn btn-sm btn-primary"
                            type="button"
                            onClick={() => saveEdit(task)}
                          >
                            Save
                          </button>
                          <button
                            className="btn btn-sm"
                            type="button"
                            onClick={() => setEditingTaskId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <strong>{task.title}</strong>
                          <div className="task-meta">
                            <span>{task.topic}</span>
                            <span>{task.source}</span>
                            {task.lessonNumber ? (
                              <span>Lesson #{task.lessonNumber}</span>
                            ) : null}
                            {task.startSeconds !== null &&
                            task.endSeconds !== null ? (
                              <span className="tabular">
                                {formatSec(task.startSeconds)}–
                                {formatSec(task.endSeconds)}
                              </span>
                            ) : null}
                            <span className="tabular">{task.minutes}m planned</span>
                            <span className="tabular">
                              {task.progress.actualMinutes || 0}m logged
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="row">
                      {task.type === 'lesson' ? (
                        <label className="row" style={{ fontSize: 12 }}>
                          <input
                            type="checkbox"
                            checked={Boolean(task.progress.watched)}
                            onChange={(e) =>
                              updateProgress(task, { watched: e.target.checked })
                            }
                          />
                          Watched
                        </label>
                      ) : null}

                      <select
                        aria-label={`Status for ${task.title}`}
                        className="select"
                        style={{ width: 'auto' }}
                        value={task.progress.status}
                        onChange={(e) =>
                          updateProgress(task, { status: e.target.value })
                        }
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      {isTiming ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary tabular"
                          onClick={() => stopTimerAndSave(task)}
                        >
                          Stop ({formatSec(timerSeconds)})
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setTimerTaskId(task._id);
                            setTimerSeconds(0);
                          }}
                        >
                          Timer
                        </button>
                      )}

                      {task.url ? (
                        <a
                          className="btn btn-sm"
                          href={task.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Link
                        </a>
                      ) : null}

                      <button
                        type="button"
                        className="btn btn-sm"
                        title="Move up"
                        onClick={() => moveTask(task, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        title="Move down"
                        onClick={() => moveTask(task, 1)}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setEditingTaskId(task._id);
                          setEditDraft({
                            title: task.title,
                            minutes: task.minutes,
                          });
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  {task.questions?.length > 0 ? (
                    <ul style={{ margin: '4px 0 0 18px', padding: 0, fontSize: 13 }}>
                      {task.questions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  ) : null}

                  <input
                    className="input"
                    placeholder="Notes or mistake log for this task..."
                    defaultValue={task.progress.notes || ''}
                    onBlur={(e) => {
                      if (e.target.value !== (task.progress.notes || '')) {
                        updateProgress(task, { notes: e.target.value });
                      }
                    }}
                  />
                </div>
              );
            })}
          </section>
        ))
      )}
    </div>
  );
}
