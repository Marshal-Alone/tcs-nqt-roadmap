import { useState } from 'react';
import { api } from '../api.js';

export default function ImportExport() {
  const [rawText, setRawText] = useState('');
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handlePreview = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    setPreview(null);
    try {
      const res = await api.previewImport(rawText);
      setPreview(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApply = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await api.applyImport(rawText);
      setMessage(
        `Imported ${res.importedDays} day(s) and ${res.importedTasks} task(s). Existing progress preserved.`
      );
      setPreview(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText(text);
    setPreview(null);
    setMessage('');
    setError('');
  };

  const handleXlsxUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await api.uploadXlsx(file);
      setMessage(
        `Workbook imported (${res.sheets.join(', ')}): ${res.topicsProcessed} rows processed.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Import &amp; Export</h1>
          <p className="page-subtitle">
            Paste or upload schemaVersion 1 JSON or JSONL plans. Preview changes
            before applying; existing progress, notes, and Java drafts are preserved.
          </p>
        </div>
        <div className="row">
          <a className="btn" href="/api/export?format=json">
            Export JSON
          </a>
          <a className="btn" href="/api/export?format=csv">
            Export CSV
          </a>
        </div>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}
      {message ? <div className="alert alert-success">{message}</div> : null}

      <div className="card stack">
        <div className="row-between">
          <strong>Daily Plan JSON / JSONL</strong>
          <label className="btn btn-sm">
            Load JSON/JSONL file
            <input
              type="file"
              accept=".json,.jsonl,application/json"
              style={{ display: 'none' }}
              onChange={handleFile}
            />
          </label>
        </div>
        <textarea
          rows={12}
          className="textarea"
          placeholder='{"schemaVersion": 1, "planDate": "2027-01-01", "dayNumber": 1, "title": "...", "tasks": [...]}'
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
        />
        <div className="row">
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || !rawText.trim()}
            onClick={handlePreview}
          >
            Preview import
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy || !preview}
            onClick={handleApply}
          >
            Apply import
          </button>
        </div>
      </div>

      {preview ? (
        <div className="card stack">
          <h2 className="card-title">Preview Summary</h2>
          <div className="row tabular">
            <span className="badge">Days: {preview.summary.daysCount}</span>
            <span className="badge">New days: {preview.summary.newDays}</span>
            <span className="badge">Updated days: {preview.summary.updatedDays}</span>
            <span className="badge badge-solved">
              New tasks: {preview.summary.newTasks}
            </span>
            <span className="badge badge-learning">
              Updated tasks: {preview.summary.updatedTasks}
            </span>
            <span className="badge">
              Unchanged: {preview.summary.unchangedTasks}
            </span>
          </div>
        </div>
      ) : null}

      <div className="card stack">
        <strong>Optional Workbook Import (TCS-NQT-Full-Sheet-Tracker.xlsx)</strong>
        <p className="page-subtitle">
          Preserves sheet names and flags user-marked lessons without marking tests
          as solved.
        </p>
        <div>
          <input
            type="file"
            accept=".xlsx"
            disabled={busy}
            onChange={handleXlsxUpload}
          />
        </div>
      </div>
    </div>
  );
}
