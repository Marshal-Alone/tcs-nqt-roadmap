import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { Plan } from '../models/Plan.js';
import { Task } from '../models/Task.js';
import { TaskProgress } from '../models/TaskProgress.js';
import { Topic } from '../models/Topic.js';
import { PracticeSet } from '../models/PracticeSet.js';
import { parseImportInput } from '../utils/validation.js';
import { applyImport } from '../services/importService.js';
import { CURRICULUM_TOPICS } from './seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function runSeed({ resetNonCorePlans = false } = {}) {
  const jsonlPath = path.resolve(__dirname, 'daily-plans.jsonl');
  const rawJsonl = fs.readFileSync(jsonlPath, 'utf8');
  const plans = parseImportInput(rawJsonl);

  if (resetNonCorePlans) {
    await TaskProgress.collection.dropIndex('taskId_1').catch(() => {});
    const maxDay = Math.max(...plans.map((p) => p.dayNumber));
    await Plan.deleteMany({ dayNumber: { $gt: maxDay } });
    await Task.deleteMany({ dayNumber: { $gt: maxDay } });
    await TaskProgress.deleteMany({ dayNumber: { $gt: maxDay } });
  }

  const importRes = await applyImport(plans, { source: 'seed-45-day' });

  const topicOps = CURRICULUM_TOPICS.map((t) => ({
    updateOne: {
      filter: { slug: t.slug },
      update: {
        $set: {
          subject: t.subject,
          name: t.name,
          orderIndex: t.orderIndex,
          prerequisites: t.prerequisites || [],
          resources: t.resources || [],
          practiceSets: t.practiceSets || [],
          sheetOrigin: t.sheetOrigin || 'Curriculum',
          userMarkedLesson: Boolean(t.userMarkedLesson),
        },
        $setOnInsert: {
          status: 'Not started',
          notes: '',
        },
      },
      upsert: true,
    },
  }));
  if (topicOps.length) {
    await Topic.bulkWrite(topicOps, { ordered: false });
  }

  const setsPath = path.resolve(__dirname, 'practiceSets.json');
  let setsCount = 0;
  if (fs.existsSync(setsPath)) {
    const sets = JSON.parse(fs.readFileSync(setsPath, 'utf8'));
    const setOps = sets.map((s) => ({
      updateOne: {
        filter: { setId: s.setId },
        update: { $set: s },
        upsert: true,
      },
    }));
    if (setOps.length) {
      await PracticeSet.bulkWrite(setOps, { ordered: false });
      setsCount = setOps.length;
    }
  }

  return {
    ...importRes,
    topicsSeeded: topicOps.length,
    practiceSetsSeeded: setsCount,
  };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
  connectDB()
    .then(() => runSeed({ resetNonCorePlans: true }))
    .then((res) => {
      console.log('Seed complete:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
