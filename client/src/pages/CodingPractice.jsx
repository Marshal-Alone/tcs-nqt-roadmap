import { useEffect, useState } from 'react';
import { api } from '../api.js';

const STATUS_OPTIONS = ['Not started', 'Learning', 'Attempted', 'Solved', 'Revisit'];

export default function CodingPractice() {
  const [tasks, setTasks] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    status: 'Not started',
    difficulty: '',
    codeDraft: '',
    testCases: '',
    timeComplexity: '',
    spaceComplexity: '',
    notes: '',
    reviewDate: '',
  });

  useEffect(() => {
    api
      .getProgress()
      .then((res) => {
        const coding = (res.tasks || []).filter((t) => t.type === 'coding');
        setTasks(coding);
        if (coding.length > 0) {
          selectTask(coding[0]);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const selectTask = (task) => {
    setSelectedId(task._id);
    setMessage('');
    setForm({
      status: task.progress?.status || 'Not started',
      difficulty: task.progress?.difficulty || '',
      codeDraft: task.progress?.codeDraft || '',
      testCases: task.progress?.testCases || '',
      timeComplexity: task.progress?.timeComplexity || '',
      spaceComplexity: task.progress?.spaceComplexity || '',
      notes: task.progress?.notes || '',
      reviewDate: task.progress?.reviewDate || '',
    });
  };

  const selectedTask = tasks.find((t) => t._id === selectedId);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await api.updateTaskProgress(selectedTask._id, form);
      setTasks((prev) =>
        prev.map((t) =>
          t._id === selectedTask._id ? { ...t, progress: res.progress } : t
        )
      );
      setMessage('Java draft and notes saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="card">Loading coding problems...</div>;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Coding Practice (Java)</h1>
          <p className="page-subtitle">
            Store Java drafts as plain text, complexity, test cases, and review
            dates. Code is never executed on the server.
          </p>
        </div>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}
      {message ? <div className="alert alert-success">{message}</div> : null}

      {tasks.length === 0 ? (
        <div className="empty-state">No coding problems imported yet.</div>
      ) : (
        <div className="grid-2" style={{ gridTemplateColumns: 'minmax(260px, 1fr) minmax(320px, 2fr)' }}>
          <div className="card stack" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
            <h2 className="card-title">Problems ({tasks.length})</h2>
            {tasks.map((t) => (
              <button
                key={t._id}
                type="button"
                className={`btn ${t._id === selectedId ? 'btn-primary' : ''}`}
                style={{ justifyContent: 'space-between', textAlign: 'left' }}
                onClick={() => selectTask(t)}
              >
                <span>
                  D{t.dayNumber}: {t.title}
                </span>
                <span className="badge">{t.progress?.status || 'Not started'}</span>
              </button>
            ))}
          </div>

          {selectedTask ? (
            <form className="card stack" onSubmit={handleSave}>
              <div className="row-between">
                <div>
                  <strong>{selectedTask.title}</strong>
                  <div className="task-meta">
                    <span>Day {selectedTask.dayNumber}</span>
                    <span>{selectedTask.source}</span>
                    <span>{selectedTask.topic}</span>
                    {selectedTask.problemRef ? (
                      <span>{selectedTask.problemRef}</span>
                    ) : null}
                  </div>
                </div>
                {selectedTask.url ? (
                  <a
                    className="btn btn-sm"
                    href={selectedTask.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open problem
                  </a>
                ) : null}
              </div>

              <div className="grid-4" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                <label>
                  Status
                  <select
                    className="select"
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Difficulty
                  <select
                    className="select"
                    value={form.difficulty}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, difficulty: e.target.value }))
                    }
                  >
                    <option value="">Unspecified</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </label>
                <label>
                  Next review date
                  <input
                    type="date"
                    className="input"
                    value={form.reviewDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, reviewDate: e.target.value }))
                    }
                  />
                </label>
              </div>

              <div className="grid-2">
                <label>
                  Time complexity
                  <input
                    className="input"
                    placeholder="e.g. O(log n)"
                    value={form.timeComplexity}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, timeComplexity: e.target.value }))
                    }
                  />
                </label>
                <label>
                  Space complexity
                  <input
                    className="input"
                    placeholder="e.g. O(1)"
                    value={form.spaceComplexity}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, spaceComplexity: e.target.value }))
                    }
                  />
                </label>
              </div>

              <label>
                Java code draft
                <textarea
                  rows={10}
                  className="textarea"
                  placeholder="class Solution { ... }"
                  value={form.codeDraft}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, codeDraft: e.target.value }))
                  }
                />
              </label>

              <label>
                Test cases (input / expected output)
                <textarea
                  rows={3}
                  className="textarea"
                  placeholder="0 -> true, 121 -> true, -121 -> false"
                  value={form.testCases}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, testCases: e.target.value }))
                  }
                />
              </label>

              <label>
                Solution notes
                <textarea
                  rows={3}
                  className="textarea"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </label>

              <div className="row">
                <button className="btn btn-primary" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save draft'}
                </button>
              </div>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
}
