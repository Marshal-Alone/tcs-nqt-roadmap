import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { Plan } from '../models/Plan.js';
import { Task } from '../models/Task.js';
import { TaskProgress, TASK_STATUSES } from '../models/TaskProgress.js';
import { Topic } from '../models/Topic.js';
import { Attempt } from '../models/Attempt.js';
import { ReviewNote } from '../models/ReviewNote.js';
import { PracticeSet } from '../models/PracticeSet.js';
import {
  daysBetweenIso,
  getLast7DaysKolkata,
  getTodayKolkata,
  isValidIsoDate,
} from '../utils/dateUtils.js';
import { containsUnsafeHtml, parseImportInput } from '../utils/validation.js';
import { applyImport, previewImport } from '../services/importService.js';
import { importWorkbookBuffer } from '../services/xlsxImporter.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

function mergeTasksWithProgress(tasks, progressList) {
  const progMap = new Map(
    progressList.map((p) => [`${p.dayNumber}:${p.taskKey}`, p])
  );
  return tasks.map((t) => {
    const p = progMap.get(`${t.dayNumber}:${t.taskKey}`);
    return {
      ...t,
      progress: p || {
        dayNumber: t.dayNumber,
        taskKey: t.taskKey,
        status: 'Not started',
        watched: false,
        watchedSeconds: 0,
        actualMinutes: 0,
        attemptedCount: 0,
        correctCount: 0,
        answers: [],
        notes: '',
        codeDraft: '',
        testCases: '',
        timeComplexity: '',
        spaceComplexity: '',
        difficulty: '',
        reviewDate: '',
        lastStudiedAt: null,
      },
    };
  });
}

router.get('/dashboard', async (_req, res, next) => {
  try {
    const today = getTodayKolkata();
    const dDayDate = '2027-02-14';
    const daysRemaining = daysBetweenIso(today, dDayDate);

    const [plans, tasks, progressList, attempts, topics] = await Promise.all([
      Plan.find().sort({ dayNumber: 1 }).lean(),
      Task.find().sort({ dayNumber: 1, orderIndex: 1 }).lean(),
      TaskProgress.find().lean(),
      Attempt.find().lean(),
      Topic.find().lean(),
    ]);

    const merged = mergeTasksWithProgress(tasks, progressList);
    const todayPlan =
      plans.find((p) => p.planDate === today) ||
      plans.find((p) => p.phase === 'core-45') ||
      plans[0] ||
      null;

    const todayTasks = todayPlan
      ? merged.filter((t) => t.dayNumber === todayPlan.dayNumber)
      : [];

    const nextTask =
      todayTasks.find((t) => t.progress.status !== 'Solved') ||
      merged.find((t) => t.progress.status !== 'Solved') ||
      null;

    const plannedMinutes = todayTasks.reduce((s, t) => s + t.minutes, 0);
    const actualMinutes = todayTasks.reduce(
      (s, t) => s + (t.progress.actualMinutes || 0),
      0
    );

    const completedTasks = merged.filter((t) => t.progress.status === 'Solved').length;
    const totalTasks = merged.length;

    const codingTasks = merged.filter((t) => t.type === 'coding');
    const solvedProblems = codingTasks.filter(
      (t) => t.progress.status === 'Solved'
    ).length;

    let totalAttempted = 0;
    let totalCorrect = 0;
    for (const p of progressList) {
      totalAttempted += p.attemptedCount || 0;
      totalCorrect += p.correctCount || 0;
    }
    const accuracy =
      totalAttempted > 0
        ? Math.round((totalCorrect / totalAttempted) * 1000) / 10
        : null;

    // Weak topics: Revisit status, or attempted > 0 with accuracy < 60%
    const topicStats = new Map();
    for (const t of merged) {
      const key = `${t.subject}:${t.topic}`;
      const cur = topicStats.get(key) || {
        subject: t.subject,
        topic: t.topic,
        attempted: 0,
        correct: 0,
        revisitCount: 0,
      };
      cur.attempted += t.progress.attemptedCount || 0;
      cur.correct += t.progress.correctCount || 0;
      if (t.progress.status === 'Revisit') cur.revisitCount += 1;
      topicStats.set(key, cur);
    }
    const weakTopics = Array.from(topicStats.values())
      .filter(
        (item) =>
          item.revisitCount > 0 ||
          (item.attempted > 0 && item.correct / item.attempted < 0.6)
      )
      .map((item) => ({
        ...item,
        accuracy:
          item.attempted > 0
            ? Math.round((item.correct / item.attempted) * 1000) / 10
            : null,
      }))
      .slice(0, 8);

    // 7-day activity chart in Asia/Kolkata
    const last7 = getLast7DaysKolkata(today);
    const activityMap = new Map(
      last7.map((date) => [
        date,
        { date, minutes: 0, solved: 0, attempted: 0, correct: 0 },
      ])
    );

    for (const a of attempts) {
      const slot = activityMap.get(a.date);
      if (slot) {
        slot.minutes += a.minutesSpent || 0;
        slot.attempted += a.attempted || 0;
        slot.correct += a.correct || 0;
      }
    }
    for (const p of progressList) {
      if (p.lastStudiedAt) {
        const studiedDay = getTodayKolkata(new Date(p.lastStudiedAt));
        const slot = activityMap.get(studiedDay);
        if (slot && p.status === 'Solved') {
          slot.solved += 1;
        }
      }
    }

    // Subject breakdown
    const subjectMap = new Map();
    for (const t of merged) {
      const cur = subjectMap.get(t.subject) || {
        subject: t.subject,
        total: 0,
        completed: 0,
        plannedMinutes: 0,
        actualMinutes: 0,
      };
      cur.total += 1;
      if (t.progress.status === 'Solved') cur.completed += 1;
      cur.plannedMinutes += t.minutes;
      cur.actualMinutes += t.progress.actualMinutes || 0;
      subjectMap.set(t.subject, cur);
    }

    res.json({
      today,
      dDayDate,
      daysRemaining,
      todayPlan,
      nextTask,
      plannedMinutes,
      actualMinutes,
      completedTasks,
      totalTasks,
      solvedProblems,
      totalCodingProblems: codingTasks.length,
      totalAttempted,
      totalCorrect,
      accuracy,
      weakTopics,
      sevenDayActivity: Array.from(activityMap.values()),
      subjectBreakdown: Array.from(subjectMap.values()),
      topicsCount: topics.length,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/plans', async (req, res, next) => {
  try {
    const phaseFilter = req.query.phase;
    const query = phaseFilter ? { phase: phaseFilter } : {};
    const [plans, tasks, progressList] = await Promise.all([
      Plan.find(query).sort({ dayNumber: 1 }).lean(),
      Task.find().sort({ dayNumber: 1, orderIndex: 1 }).lean(),
      TaskProgress.find().lean(),
    ]);

    const progMap = new Map(
      progressList.map((p) => [`${p.dayNumber}:${p.taskKey}`, p])
    );

    const tasksByDay = new Map();
    for (const t of tasks) {
      const arr = tasksByDay.get(t.dayNumber) || [];
      arr.push({
        ...t,
        progress: progMap.get(`${t.dayNumber}:${t.taskKey}`) || {
          status: 'Not started',
          watched: false,
          actualMinutes: 0,
        },
      });
      tasksByDay.set(t.dayNumber, arr);
    }

    const result = plans.map((plan) => {
      const dayTasks = tasksByDay.get(plan.dayNumber) || [];
      const completed = dayTasks.filter(
        (t) => t.progress.status === 'Solved'
      ).length;
      const plannedMinutes = dayTasks.reduce((s, t) => s + t.minutes, 0);
      const actualMinutes = dayTasks.reduce(
        (s, t) => s + (t.progress.actualMinutes || 0),
        0
      );
      return {
        ...plan,
        totalTasks: dayTasks.length,
        completedTasks: completed,
        plannedMinutes,
        actualMinutes,
        tasks: dayTasks,
      };
    });

    res.json({ plans: result, today: getTodayKolkata() });
  } catch (err) {
    next(err);
  }
});

router.post('/plans', async (req, res, next) => {
  try {
    const plans = parseImportInput(req.body);
    const result = await applyImport(plans, { source: 'api' });
    res.status(201).json(result);
  } catch (err) {
    if (err.statusCode === 400 || err.validationErrors) {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

router.get('/plans/:dayOrId', async (req, res, next) => {
  try {
    const { dayOrId } = req.params;
    let plan = null;
    if (/^\d+$/.test(dayOrId)) {
      plan = await Plan.findOne({ dayNumber: Number(dayOrId) }).lean();
    } else if (mongoose.Types.ObjectId.isValid(dayOrId)) {
      plan = await Plan.findById(dayOrId).lean();
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(dayOrId)) {
      plan = await Plan.findOne({ planDate: dayOrId }).lean();
    }

    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    const [tasks, progressList] = await Promise.all([
      Task.find({ dayNumber: plan.dayNumber }).sort({ orderIndex: 1 }).lean(),
      TaskProgress.find({ dayNumber: plan.dayNumber }).lean(),
    ]);

    return res.json({
      plan,
      tasks: mergeTasksWithProgress(tasks, progressList),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/plans/:dayNumber', async (req, res, next) => {
  try {
    const dayNumber = Number(req.params.dayNumber);
    const plan = await Plan.findOne({ dayNumber });
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    const { title, orderedTaskKeys, moveUnfinishedToDay } = req.body || {};

    if (typeof title === 'string' && title.trim()) {
      if (containsUnsafeHtml(title)) {
        return res.status(400).json({ error: 'Unsafe HTML not allowed in title' });
      }
      plan.title = title.trim();
      await plan.save();
    }

    if (Array.isArray(orderedTaskKeys) && orderedTaskKeys.length > 0) {
      const ops = orderedTaskKeys.map((taskKey, idx) => ({
        updateOne: {
          filter: { dayNumber, taskKey: String(taskKey) },
          update: { $set: { orderIndex: idx } },
        },
      }));
      await Task.bulkWrite(ops);
    }

    if (moveUnfinishedToDay !== undefined) {
      const targetDay = Number(moveUnfinishedToDay);
      if (!Number.isInteger(targetDay) || targetDay < 1 || targetDay === dayNumber) {
        return res.status(400).json({ error: 'Invalid target dayNumber' });
      }
      const targetPlan = await Plan.findOne({ dayNumber: targetDay }).lean();
      if (!targetPlan) {
        return res.status(404).json({ error: `Target day ${targetDay} not found` });
      }

      const tasks = await Task.find({ dayNumber }).lean();
      const progList = await TaskProgress.find({ dayNumber }).lean();
      const progMap = new Map(progList.map((p) => [p.taskKey, p]));

      const unfinished = tasks.filter((t) => {
        const p = progMap.get(t.taskKey);
        return !p || p.status !== 'Solved';
      });

      const existingTargetTasks = await Task.find({ dayNumber: targetDay }).lean();
      let nextOrder = existingTargetTasks.length;

      for (const t of unfinished) {
        const carriedKey = `${t.taskKey}-from-d${dayNumber}`;
        await Task.updateOne(
          { dayNumber: targetDay, taskKey: carriedKey },
          {
            $setOnInsert: {
              dayNumber: targetDay,
              taskKey: carriedKey,
              planDate: targetPlan.planDate,
              subject: t.subject,
              topic: t.topic,
              type: t.type,
              title: `${t.title} (Carried from Day ${dayNumber})`,
              source: t.source,
              url: t.url,
              minutes: t.minutes,
              lessonNumber: t.lessonNumber,
              startSeconds: t.startSeconds,
              endSeconds: t.endSeconds,
              problemRef: t.problemRef,
              questions: t.questions,
              orderIndex: nextOrder++,
            },
          },
          { upsert: true }
        );
        await TaskProgress.updateOne(
          { dayNumber: targetDay, taskKey: carriedKey },
          {
            $setOnInsert: {
              dayNumber: targetDay,
              taskKey: carriedKey,
              status: 'Revisit',
            },
          },
          { upsert: true }
        );
      }
    }

    const updatedTasks = await Task.find({ dayNumber }).sort({ orderIndex: 1 }).lean();
    const updatedProg = await TaskProgress.find({ dayNumber }).lean();
    return res.json({
      plan,
      tasks: mergeTasksWithProgress(updatedTasks, updatedProg),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/tasks/:id/progress', async (req, res, next) => {
  try {
    const { id } = req.params;
    let task = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      task = await Task.findById(id).lean();
    } else if (id.includes(':')) {
      const [dStr, ...rest] = id.split(':');
      task = await Task.findOne({
        dayNumber: Number(dStr),
        taskKey: rest.join(':'),
      }).lean();
    }

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const body = req.body || {};
    const existing = await TaskProgress.findOne({
      dayNumber: task.dayNumber,
      taskKey: task.taskKey,
    }).lean();

    const update = {};
    if (body.status !== undefined) {
      if (!TASK_STATUSES.includes(body.status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      update.status = body.status;
    }
    if (body.watched !== undefined) update.watched = Boolean(body.watched);
    if (body.watchedSeconds !== undefined) {
      const ws = Number(body.watchedSeconds);
      if (!Number.isFinite(ws) || ws < 0) {
        return res.status(400).json({ error: 'Invalid watchedSeconds' });
      }
      update.watchedSeconds = Math.round(ws);
    }
    if (body.actualMinutes !== undefined) {
      const am = Number(body.actualMinutes);
      if (!Number.isFinite(am) || am < 0) {
        return res.status(400).json({ error: 'Invalid actualMinutes' });
      }
      update.actualMinutes = Math.round(am);
    }

    const nextAttempted =
      body.attemptedCount !== undefined
        ? Number(body.attemptedCount)
        : existing?.attemptedCount || 0;
    const nextCorrect =
      body.correctCount !== undefined
        ? Number(body.correctCount)
        : existing?.correctCount || 0;

    if (
      !Number.isInteger(nextAttempted) ||
      nextAttempted < 0 ||
      !Number.isInteger(nextCorrect) ||
      nextCorrect < 0 ||
      nextCorrect > nextAttempted
    ) {
      return res.status(400).json({
        error: 'correctCount must be between 0 and attemptedCount',
      });
    }
    if (body.attemptedCount !== undefined) update.attemptedCount = nextAttempted;
    if (body.correctCount !== undefined) update.correctCount = nextCorrect;

    for (const textField of [
      'notes',
      'codeDraft',
      'testCases',
      'timeComplexity',
      'spaceComplexity',
    ]) {
      if (body[textField] !== undefined) {
        update[textField] = String(body[textField]);
      }
    }
    if (body.difficulty !== undefined) {
      if (!['', 'Easy', 'Medium', 'Hard'].includes(body.difficulty)) {
        return res.status(400).json({ error: 'Invalid difficulty' });
      }
      update.difficulty = body.difficulty;
    }
    if (body.reviewDate !== undefined) {
      if (body.reviewDate !== '' && !isValidIsoDate(body.reviewDate)) {
        return res.status(400).json({ error: 'Invalid reviewDate' });
      }
      update.reviewDate = body.reviewDate;
    }
    if (Array.isArray(body.answers)) {
      update.answers = body.answers.slice(0, 50).map((a) => ({
        question: String(a.question || ''),
        userAnswer: String(a.userAnswer || ''),
        correct: Boolean(a.correct),
      }));
    }

    update.lastStudiedAt = new Date();

    const saved = await TaskProgress.findOneAndUpdate(
      { dayNumber: task.dayNumber, taskKey: task.taskKey },
      { $set: update },
      { upsert: true, new: true }
    ).lean();

    const deltaAttempted = Math.max(
      0,
      (saved.attemptedCount || 0) - (existing?.attemptedCount || 0)
    );
    const deltaCorrect = Math.max(
      0,
      (saved.correctCount || 0) - (existing?.correctCount || 0)
    );
    const deltaMinutes = Math.max(
      0,
      (saved.actualMinutes || 0) - (existing?.actualMinutes || 0)
    );

    if (deltaAttempted > 0 || deltaMinutes > 0) {
      await Attempt.create({
        dayNumber: task.dayNumber,
        taskKey: task.taskKey,
        subject: task.subject,
        date: getTodayKolkata(),
        attempted: deltaAttempted,
        correct: deltaCorrect,
        minutesSpent: deltaMinutes,
        notes: saved.notes || '',
      });
    }

    return res.json({ progress: saved });
  } catch (err) {
    return next(err);
  }
});

router.patch('/tasks/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const { title, minutes, url, topic } = req.body || {};
    if (typeof title === 'string' && title.trim()) {
      if (containsUnsafeHtml(title)) {
        return res.status(400).json({ error: 'Unsafe HTML not allowed' });
      }
      task.title = title.trim();
    }
    if (typeof topic === 'string' && topic.trim()) {
      if (containsUnsafeHtml(topic)) {
        return res.status(400).json({ error: 'Unsafe HTML not allowed' });
      }
      task.topic = topic.trim();
    }
    if (minutes !== undefined) {
      const m = Number(minutes);
      if (!Number.isInteger(m) || m < 1 || m > 600) {
        return res.status(400).json({ error: 'Minutes must be 1..600' });
      }
      task.minutes = m;
    }
    if (url !== undefined) {
      if (url === null || url === '') {
        task.url = null;
      } else {
        try {
          const parsed = new URL(String(url));
          if (parsed.protocol !== 'https:') {
            return res.status(400).json({ error: 'URL must use https://' });
          }
          task.url = parsed.toString();
        } catch {
          return res.status(400).json({ error: 'Invalid URL' });
        }
      }
    }

    await task.save();
    return res.json({ task });
  } catch (err) {
    return next(err);
  }
});

router.post('/import/preview', async (req, res, next) => {
  try {
    const payload = req.body?.payload !== undefined ? req.body.payload : req.body;
    const plans = parseImportInput(payload);
    const preview = await previewImport(plans);
    return res.json(preview);
  } catch (err) {
    if (err.statusCode === 400 || err.validationErrors || err instanceof Error) {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

router.post('/import/apply', async (req, res, next) => {
  try {
    const payload = req.body?.payload !== undefined ? req.body.payload : req.body;
    const plans = parseImportInput(payload);
    const result = await applyImport(plans, { source: 'import' });
    return res.json(result);
  } catch (err) {
    if (err.statusCode === 400 || err.validationErrors || err instanceof Error) {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
});

router.post('/import/xlsx', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No .xlsx file uploaded' });
    }
    const summary = await importWorkbookBuffer(req.file.buffer);
    return res.json(summary);
  } catch (err) {
    return next(err);
  }
});

router.get('/topics', async (req, res, next) => {
  try {
    const { subject, q, status } = req.query;
    const filter = {};
    if (subject && subject !== 'all') filter.subject = subject;
    if (status && status !== 'all') filter.status = status;
    if (q && String(q).trim()) {
      const regex = new RegExp(
        String(q)
          .trim()
          .replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      filter.$or = [{ name: regex }, { sheetOrigin: regex }, { slug: regex }];
    }

    const topics = await Topic.find(filter)
      .sort({ subject: 1, orderIndex: 1 })
      .lean();
    res.json({ topics });
  } catch (err) {
    next(err);
  }
});

router.patch('/topics/:slug', async (req, res, next) => {
  try {
    const { status, notes } = req.body || {};
    const update = {};
    if (status !== undefined) {
      if (!TASK_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      update.status = status;
    }
    if (notes !== undefined) {
      update.notes = String(notes);
    }
    const topic = await Topic.findOneAndUpdate(
      { slug: req.params.slug },
      { $set: update },
      { new: true }
    ).lean();
    if (!topic) return res.status(404).json({ error: 'Topic not found' });
    return res.json({ topic });
  } catch (err) {
    return next(err);
  }
});

router.get('/practice-sets', async (req, res, next) => {
  try {
    const { category } = req.query;
    const filter = category && category !== 'all' ? { category } : {};
    const sets = await PracticeSet.find(filter).sort({ setId: 1 }).lean();
    res.json({ sets });
  } catch (err) {
    next(err);
  }
});

router.get('/progress', async (_req, res, next) => {
  try {
    const [tasks, progressList] = await Promise.all([
      Task.find().sort({ dayNumber: 1, orderIndex: 1 }).lean(),
      TaskProgress.find().lean(),
    ]);

    const merged = mergeTasksWithProgress(tasks, progressList);
    const bySubject = {};
    const bySource = {};
    const byDay = {};

    for (const t of merged) {
      const done = t.progress.status === 'Solved' ? 1 : 0;

      if (!bySubject[t.subject]) bySubject[t.subject] = { completed: 0, total: 0 };
      bySubject[t.subject].total += 1;
      bySubject[t.subject].completed += done;

      if (!bySource[t.source]) bySource[t.source] = { completed: 0, total: 0 };
      bySource[t.source].total += 1;
      bySource[t.source].completed += done;

      if (!byDay[t.dayNumber]) byDay[t.dayNumber] = { completed: 0, total: 0 };
      byDay[t.dayNumber].total += 1;
      byDay[t.dayNumber].completed += done;
    }

    res.json({
      tasks: merged,
      bySubject,
      bySource,
      byDay,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews', async (_req, res, next) => {
  try {
    const notes = await ReviewNote.find().sort({ createdAt: -1 }).lean();
    res.json({ notes });
  } catch (err) {
    next(err);
  }
});

router.post('/reviews', async (req, res, next) => {
  try {
    const { title, content, subject, dayNumber, taskKey, topicSlug, nextReviewDate } =
      req.body || {};
    if (!title || containsUnsafeHtml(title) || containsUnsafeHtml(content || '')) {
      return res.status(400).json({ error: 'Valid non-HTML title is required' });
    }
    const created = await ReviewNote.create({
      title: String(title).trim(),
      content: String(content || ''),
      subject: subject || 'review',
      dayNumber: dayNumber || null,
      taskKey: taskKey || '',
      topicSlug: topicSlug || '',
      nextReviewDate: nextReviewDate || '',
    });
    return res.status(201).json({ note: created });
  } catch (err) {
    return next(err);
  }
});

router.patch('/reviews/:id', async (req, res, next) => {
  try {
    const { resolved, content } = req.body || {};
    const update = {};
    if (resolved !== undefined) update.resolved = Boolean(resolved);
    if (content !== undefined) update.content = String(content);
    const note = await ReviewNote.findByIdAndUpdate(
      req.params.id,
      { $set: update },
      { new: true }
    ).lean();
    if (!note) return res.status(404).json({ error: 'Review note not found' });
    return res.json({ note });
  } catch (err) {
    return next(err);
  }
});

router.get('/export', async (req, res, next) => {
  try {
    const format = String(req.query.format || 'json').toLowerCase();
    const [plans, tasks, progressList, topics] = await Promise.all([
      Plan.find().sort({ dayNumber: 1 }).lean(),
      Task.find().sort({ dayNumber: 1, orderIndex: 1 }).lean(),
      TaskProgress.find().lean(),
      Topic.find().sort({ subject: 1, orderIndex: 1 }).lean(),
    ]);

    const merged = mergeTasksWithProgress(tasks, progressList);

    if (format === 'csv') {
      const escapeCsv = (v) =>
        `"${String(v ?? '').replaceAll('"', '""').replace(/\r?\n/g, ' ')}"`;
      const header = [
        'dayNumber',
        'planDate',
        'taskKey',
        'subject',
        'topic',
        'type',
        'title',
        'source',
        'minutes',
        'status',
        'watched',
        'actualMinutes',
        'attemptedCount',
        'correctCount',
        'reviewDate',
      ].join(',');

      const rows = merged.map((t) =>
        [
          t.dayNumber,
          t.planDate,
          t.taskKey,
          t.subject,
          t.topic,
          t.type,
          t.title,
          t.source,
          t.minutes,
          t.progress.status,
          t.progress.watched,
          t.progress.actualMinutes,
          t.progress.attemptedCount,
          t.progress.correctCount,
          t.progress.reviewDate,
        ]
          .map(escapeCsv)
          .join(',')
      );

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="tcs-prep-progress.csv"'
      );
      return res.send([header, ...rows].join('\n'));
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="tcs-prep-export.json"'
    );
    return res.json({
      exportedAt: new Date().toISOString(),
      plans,
      tasks: merged,
      topics,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
