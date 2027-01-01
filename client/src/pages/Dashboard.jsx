import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .dashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <div className="card">Loading dashboard...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <div className="empty-state">No data available yet.</div>;

  const maxMinutes = Math.max(
    10,
    ...data.sevenDayActivity.map((d) => d.minutes || 0)
  );

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle tabular">
            Today (Asia/Kolkata): {data.today} | Target D-day: {data.dDayDate} (
            {data.daysRemaining >= 0
              ? `${data.daysRemaining} days left`
              : `${Math.abs(data.daysRemaining)} days past`}
            )
          </p>
        </div>
        {data.nextTask ? (
          <Link
            className="btn btn-primary"
            to={`/today?day=${data.nextTask.dayNumber}`}
          >
            Resume Day {data.nextTask.dayNumber}
          </Link>
        ) : null}
      </div>

      <div className="grid-4">
        <div className="card">
          <div className="card-title">Completed tasks</div>
          <div className="kpi-value tabular">
            {data.completedTasks} / {data.totalTasks}
          </div>
          <div className="kpi-sub">Across all imported days</div>
        </div>
        <div className="card">
          <div className="card-title">Today planned vs actual</div>
          <div className="kpi-value tabular">
            {data.actualMinutes}m / {data.plannedMinutes}m
          </div>
          <div className="kpi-sub">
            {data.todayPlan
              ? `Day ${data.todayPlan.dayNumber}`
              : 'No plan for today'}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Solved coding problems</div>
          <div className="kpi-value tabular">
            {data.solvedProblems} / {data.totalCodingProblems}
          </div>
          <div className="kpi-sub">Java TUF NQT &amp; practice</div>
        </div>
        <div className="card">
          <div className="card-title">Accuracy</div>
          <div className="kpi-value tabular">
            {data.accuracy === null ? '—' : `${data.accuracy}%`}
          </div>
          <div className="kpi-sub tabular">
            {data.totalAttempted > 0
              ? `${data.totalCorrect} / ${data.totalAttempted} attempts`
              : 'No attempts recorded yet'}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Next task</h2>
          {data.nextTask ? (
            <div className="stack">
              <div>
                <strong>{data.nextTask.title}</strong>
                <div className="task-meta">
                  <span className="badge">{data.nextTask.subject}</span>
                  <span>{data.nextTask.topic}</span>
                  <span className="tabular">{data.nextTask.minutes} min</span>
                  <span>Day {data.nextTask.dayNumber}</span>
                </div>
              </div>
              <div className="row">
                <Link
                  className="btn btn-sm btn-primary"
                  to={`/today?day=${data.nextTask.dayNumber}`}
                >
                  Open in Today
                </Link>
                {data.nextTask.url ? (
                  <a
                    className="btn btn-sm"
                    href={data.nextTask.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open resource
                  </a>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              All scheduled tasks are solved, or no tasks have been imported.
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Seven-day activity (minutes)</h2>
          <div className="bar-chart">
            {data.sevenDayActivity.map((day) => {
              const pct = Math.round(((day.minutes || 0) / maxMinutes) * 100);
              return (
                <div className="bar-col" key={day.date} title={`${day.date}: ${day.minutes}m`}>
                  <div
                    className="bar-fill"
                    style={{ height: `${Math.max(4, pct)}%` }}
                  />
                  <span className="bar-label tabular">
                    {day.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title">Weak topics</h2>
          {data.weakTopics.length === 0 ? (
            <div className="empty-state">
              No weak topics flagged yet. Mark tricky tasks as Revisit or log
              attempts to track accuracy.
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Topic</th>
                    <th>Accuracy</th>
                    <th>Revisit</th>
                  </tr>
                </thead>
                <tbody>
                  {data.weakTopics.map((w) => (
                    <tr key={`${w.subject}-${w.topic}`}>
                      <td>{w.subject}</td>
                      <td>{w.topic}</td>
                      <td className="tabular">
                        {w.accuracy === null ? '—' : `${w.accuracy}%`}
                      </td>
                      <td className="tabular">{w.revisitCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="card-title">Subject progress</h2>
          {data.subjectBreakdown.length === 0 ? (
            <div className="empty-state">No subject data yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Completed</th>
                    <th>Planned</th>
                    <th>Actual</th>
                  </tr>
                </thead>
                <tbody>
                  {data.subjectBreakdown.map((s) => (
                    <tr key={s.subject}>
                      <td>{s.subject}</td>
                      <td className="tabular">
                        {s.completed} / {s.total}
                      </td>
                      <td className="tabular">{s.plannedMinutes} min</td>
                      <td className="tabular">{s.actualMinutes} min</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
