import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function AptitudePractice() {
  const [tasks, setTasks] = useState([]);
  const [sets, setSets] = useState([]);
  const [category, setCategory] = useState('all');
  const [revealed, setRevealed] = useState({});
  const [answers, setAnswers] = useState({});
  const [scoreMsg, setScoreMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getProgress(), api.getPracticeSets()])
      .then(([progRes, setsRes]) => {
        const apti = (progRes.tasks || []).filter((t) =>
          ['quant', 'di', 'reasoning', 'verbal'].includes(t.subject) &&
          (t.type === 'practice' || t.type === 'mock')
        );
        setTasks(apti);
        setSets(setsRes.sets || []);
      })
      .catch((err) => setError(err.message));
  }, []);

  const logScore = async (task, attemptedCount, correctCount) => {
    try {
      setError('');
      setScoreMsg('');
      const res = await api.updateTaskProgress(task._id, {
        attemptedCount: Number(attemptedCount),
        correctCount: Number(correctCount),
        status: Number(attemptedCount) > 0 ? 'Attempted' : task.progress.status,
      });
      setTasks((prev) =>
        prev.map((t) =>
          t._id === task._id ? { ...t, progress: res.progress } : t
        )
      );
      setScoreMsg(`Saved score for ${task.title}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredSets = sets.filter((s) =>
    category === 'all' ? true : s.category === category
  );

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Aptitude &amp; Mock Practice</h1>
          <p className="page-subtitle">
            Log attempted/correct counts honestly, and use self-contained check sets
            with hidden answers until revealed.
          </p>
        </div>
        <select
          className="select"
          style={{ width: 'auto' }}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">All check sets</option>
          <option value="quant">Quant (Q-*)</option>
          <option value="reasoning">Reasoning (R-*)</option>
          <option value="verbal">Verbal (V-*)</option>
          <option value="edge">Edge checks (E-*)</option>
          <option value="weekly">Weekly papers (W1-W6)</option>
          <option value="mock">Mock papers (M1-M5)</option>
        </select>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}
      {scoreMsg ? <div className="alert alert-success">{scoreMsg}</div> : null}

      <div className="card stack">
        <h2 className="card-title">Self-contained practice &amp; answer keys</h2>
        {filteredSets.length === 0 ? (
          <div className="empty-state">No practice sets loaded.</div>
        ) : (
          filteredSets.map((set) => (
            <div key={set.setId} className="stack" style={{ marginBottom: 16 }}>
              <strong>
                {set.title} ({set.items.length} questions)
              </strong>
              {set.items.slice(0, 30).map((item) => {
                const key = `${set.setId}:${item.id}`;
                const isShown = Boolean(revealed[key]);
                return (
                  <div key={key} className="task-item stack">
                    <div className="row-between">
                      <div>
                        <span className="badge">{item.id}</span>{' '}
                        <span>{item.prompt}</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() =>
                          setRevealed((r) => ({ ...r, [key]: !r[key] }))
                        }
                      >
                        {isShown ? 'Hide answer' : 'Reveal answer'}
                      </button>
                    </div>
                    <input
                      className="input"
                      placeholder="Your answer..."
                      value={answers[key] || ''}
                      onChange={(e) =>
                        setAnswers((a) => ({ ...a, [key]: e.target.value }))
                      }
                    />
                    {isShown ? (
                      <div className="alert">
                        <strong>Answer:</strong> {item.answer}
                        {item.explanation ? ` — ${item.explanation}` : ''}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      <div className="card stack">
        <h2 className="card-title">Log practice &amp; mock scores</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Day</th>
                <th>Task</th>
                <th>Attempted</th>
                <th>Correct</th>
                <th>Save</th>
              </tr>
            </thead>
            <tbody>
              {tasks.slice(0, 40).map((t) => (
                <ScoreRow key={t._id} task={t} onSave={logScore} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ScoreRow({ task, onSave }) {
  const [attempted, setAttempted] = useState(task.progress?.attemptedCount || 0);
  const [correct, setCorrect] = useState(task.progress?.correctCount || 0);

  return (
    <tr>
      <td className="tabular">D{task.dayNumber}</td>
      <td>
        {task.title}
        <div className="task-meta">
          <span>{task.subject}</span>
        </div>
      </td>
      <td>
        <input
          type="number"
          min="0"
          className="input tabular"
          style={{ width: 80 }}
          value={attempted}
          onChange={(e) => setAttempted(e.target.value)}
        />
      </td>
      <td>
        <input
          type="number"
          min="0"
          className="input tabular"
          style={{ width: 80 }}
          value={correct}
          onChange={(e) => setCorrect(e.target.value)}
        />
      </td>
      <td>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => onSave(task, attempted, correct)}
        >
          Save
        </button>
      </td>
    </tr>
  );
}
