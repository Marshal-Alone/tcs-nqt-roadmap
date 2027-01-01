import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Roadmap() {
  const [plans, setPlans] = useState([]);
  const [today, setToday] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api
      .getPlans()
      .then((res) => {
        setPlans(res.plans || []);
        setToday(res.today || '');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCarryForward = async (dayNumber) => {
    const targetDay = dayNumber + 1;
    if (
      !window.confirm(
        `Copy all unfinished tasks from Day ${dayNumber} to Day ${targetDay} without deleting Day ${dayNumber} history?`
      )
    ) {
      return;
    }
    try {
      setMessage('');
      setError('');
      await api.updatePlan(dayNumber, { moveUnfinishedToDay: targetDay });
      setMessage(`Copied unfinished tasks from Day ${dayNumber} to Day ${targetDay}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const visible = plans.filter((p) =>
    phaseFilter === 'all' ? true : p.phase === phaseFilter
  );

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Roadmap (45-Day NQT Checkpoint)</h1>
          <p className="page-subtitle">
            2027-01-01 to 2027-02-14. Days are never marked complete merely because
            the calendar date passed.
          </p>
        </div>
        <div className="row">
          <select
            className="select"
            style={{ width: 'auto' }}
            value={phaseFilter}
            onChange={(e) => setPhaseFilter(e.target.value)}
          >
            <option value="all">All phases</option>
            <option value="core-45">Core 45-Day Checkpoint</option>
            <option value="extension">Proposed Extension</option>
          </select>
        </div>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}
      {message ? <div className="alert alert-success">{message}</div> : null}

      {loading ? (
        <div className="card">Loading roadmap...</div>
      ) : visible.length === 0 ? (
        <div className="empty-state">No plans in this phase yet.</div>
      ) : (
        <div className="stack">
          {visible.map((plan) => {
            const isComplete =
              plan.totalTasks > 0 && plan.completedTasks === plan.totalTasks;
            const isToday = plan.planDate === today;
            return (
              <div key={plan.dayNumber} className="card row-between">
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div className="row">
                    <strong>Day {plan.dayNumber}</strong>
                    <span className="tabular">{plan.planDate}</span>
                    {isToday ? <span className="badge badge-learning">Today</span> : null}
                    <span className="badge">
                      {plan.phase === 'extension' ? 'Extension' : '45-Day Core'}
                    </span>
                    <span
                      className={`badge ${
                        isComplete ? 'badge-solved' : ''
                      }`}
                    >
                      {plan.completedTasks} / {plan.totalTasks} solved
                    </span>
                  </div>
                  <div style={{ marginTop: 4 }}>{plan.title}</div>
                  <div className="task-meta tabular">
                    <span>{plan.plannedMinutes}m planned</span>
                    <span>{plan.actualMinutes}m logged</span>
                  </div>
                </div>
                <div className="row">
                  <Link
                    className="btn btn-sm btn-primary"
                    to={`/today?day=${plan.dayNumber}`}
                  >
                    Open Day
                  </Link>
                  {!isComplete && plan.dayNumber < plans.length ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleCarryForward(plan.dayNumber)}
                    >
                      Carry unfinished
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
