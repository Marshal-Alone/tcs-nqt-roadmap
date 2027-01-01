# TCS Prep Tracker

Personal full-stack study & practice tracker for **TCS NQT 2027 (Java)**, built with React + Vite, Express, and MongoDB/Mongoose.

## Features
- **Dashboard**: `Asia/Kolkata` today view, D-day countdown (`2027-02-14`), next task & resume action, planned vs actual minutes, solved coding problems, attempt-based accuracy, weak topics, and 7-day activity chart.
- **Today**: Tasks grouped by `quant`, `di`, `reasoning`, `verbal`, `coding`, and `review` with lesson timestamps, `Watched` checkboxes, built-in timer, notes, and inline reordering/editing.
- **Roadmap**: 45-day NQT checkpoint (`2027-01-01` to `2027-02-14`) + optional extension view. Carry unfinished tasks forward without losing history.
- **Syllabus**: Searchable curriculum with prerequisite tracking, resource links, and unverified lesson flags.
- **Coding Practice (Java)**: Plain-text Java code drafts, test cases, time/space complexity, and review dates (no server-side code execution).
- **Aptitude & Mock Practice**: Self-contained practice checks (`Q-*`, `R-*`, `V-*`, `E-*`, `W1–W6`, `M1–M5`) with hidden answers until revealed, plus honest score logging.
- **Import / Export**: Validate `schemaVersion: 1` JSON/JSONL plans, dry-run preview diffs, apply idempotently without losing progress, import `TCS-NQT-Full-Sheet-Tracker.xlsx`, and export JSON/CSV.

## Setup

### 1. Environment Variables
Copy `.env.example` to `.env` and fill in your MongoDB URI and password:
```bash
cp .env.example .env
```
- Local MongoDB: `MONGODB_URI=mongodb://127.0.0.1:27017/tcs_prep_tracker`
- MongoDB Atlas: `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/tcs_prep_tracker?appName=Cluster0`
- `APP_PASSWORD`: Required when deploying publicly (enforces cookie + Bearer auth).

### 2. Install & Seed
```bash
npm install
npm install --prefix server
npm install --prefix client
npm run seed
```

### 3. Run in Development (API + Frontend)
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- API: `http://127.0.0.1:4000`

### 4. Run Tests & Production Build
```bash
npm test
npm run build
```

## Limitations
- Self-contained check sets (`Q-*`, `R-*`, `V-*`, `E-*`, `W1–W6`, `M1–M5`) come from the imported study plan; external TUF/Apna practice links open in a new tab and are not scraped automatically.
- Java code drafts are stored as text only and are not compiled or executed on the server.
