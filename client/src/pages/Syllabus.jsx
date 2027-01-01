import { useEffect, useState } from 'react';
import { api } from '../api.js';

const STATUS_OPTIONS = ['Not started', 'Learning', 'Attempted', 'Solved', 'Revisit'];

export default function Syllabus() {
  const [topics, setTopics] = useState([]);
  const [subject, setSubject] = useState('all');
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    api
      .getTopics({ subject, status, q })
      .then((res) => setTopics(res.topics || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [subject, status]);

  const statusBySlug = new Map(topics.map((t) => [t.slug, t.status]));

  const updateTopic = async (slug, patch) => {
    try {
      const res = await api.updateTopic(slug, patch);
      setTopics((prev) =>
        prev.map((t) => (t.slug === slug ? res.topic : t))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Syllabus &amp; Curriculum</h1>
          <p className="page-subtitle">
            Prerequisite order, resources, and TUF/Apna coverage. User-marked lessons
            stay unverified until tests are solved.
          </p>
        </div>
      </div>

      <div className="card row">
        <input
          className="input"
          style={{ flex: 1, minWidth: 180 }}
          placeholder="Search topics or sheets..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') load();
          }}
        />
        <select
          className="select"
          style={{ width: 'auto' }}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        >
          <option value="all">All subjects</option>
          <option value="quant">Quant</option>
          <option value="di">Data Interpretation</option>
          <option value="reasoning">Reasoning</option>
          <option value="verbal">Verbal</option>
          <option value="coding">Coding (Java)</option>
        </select>
        <select
          className="select"
          style={{ width: 'auto' }}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-primary" onClick={load}>
          Search
        </button>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading ? (
        <div className="card">Loading syllabus...</div>
      ) : topics.length === 0 ? (
        <div className="empty-state">No topics match your filters.</div>
      ) : (
        <div className="stack">
          {topics.map((topic) => {
            const missingPrereqs = (topic.prerequisites || []).filter(
              (slug) => statusBySlug.get(slug) && statusBySlug.get(slug) !== 'Solved'
            );
            return (
              <div key={topic.slug} className="card stack">
                <div className="row-between">
                  <div>
                    <div className="row">
                      <span className="badge">{topic.subject}</span>
                      <strong>{topic.name}</strong>
                      {topic.userMarkedLesson ? (
                        <span className="badge badge-revisit">
                          Lesson marked (test unverified)
                        </span>
                      ) : null}
                    </div>
                    <div className="task-meta">
                      <span>Origin: {topic.sheetOrigin}</span>
                      {missingPrereqs.length > 0 ? (
                        <span>
                          Missing prerequisites: {missingPrereqs.join(', ')}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <select
                    className="select"
                    style={{ width: 'auto' }}
                    value={topic.status}
                    onChange={(e) =>
                      updateTopic(topic.slug, { status: e.target.value })
                    }
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {topic.resources?.length > 0 || topic.practiceSets?.length > 0 ? (
                  <div className="row">
                    {topic.resources?.map((r, i) =>
                      r.url ? (
                        <a
                          key={i}
                          className="btn btn-sm"
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {r.title}
                        </a>
                      ) : (
                        <span key={i} className="badge">
                          {r.title}
                        </span>
                      )
                    )}
                    {topic.practiceSets?.map((p, i) =>
                      p.url ? (
                        <a
                          key={`ps-${i}`}
                          className="btn btn-sm"
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Practice: {p.title}
                        </a>
                      ) : null
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
