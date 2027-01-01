import XLSX from 'xlsx';
import { Topic } from '../models/Topic.js';

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function inferSubject(sheetName, text) {
  const s = `${sheetName} ${text}`.toLowerCase();
  if (s.includes('coding') || s.includes('dsa') || s.includes('array') || s.includes('string')) {
    return 'coding';
  }
  if (s.includes('verbal') || s.includes('grammar') || s.includes('error') || s.includes('vocab')) {
    return 'verbal';
  }
  if (s.includes('reason') || s.includes('syllog') || s.includes('seating') || s.includes('puzzle')) {
    return 'reasoning';
  }
  if (s.includes('di') || s.includes('chart') || s.includes('table') || s.includes('graph')) {
    return 'di';
  }
  return 'quant';
}

function normalizeSheetStatus(val) {
  const raw = String(val || '').trim().toLowerCase();
  if (raw === 'solved' || raw === 'done' || raw === 'completed') return 'Solved';
  if (raw === 'attempted') return 'Attempted';
  if (raw === 'revisit' || raw === 'review') return 'Revisit';
  if (raw === 'learning' || raw === 'in progress') return 'Learning';
  return 'Not started';
}

const USER_MARKED_LESSONS = [
  'basic calculation tricks',
  'percentages',
  'syllogism',
  'syllogisms',
];

export async function importWorkbookBuffer(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const ops = [];
  const summary = {
    sheets: workbook.SheetNames,
    topicsProcessed: 0,
  };

  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    rows.forEach((row, idx) => {
      const name =
        row.Topic ||
        row.topic ||
        row.Lesson ||
        row.Title ||
        row.Name ||
        row.Problem ||
        Object.values(row).find((v) => typeof v === 'string' && v.trim().length > 2);

      if (!name || typeof name !== 'string') return;
      const cleanName = name.trim();
      const lower = cleanName.toLowerCase();
      const subject = inferSubject(sheetName, cleanName);
      const slug = `${slugify(sheetName)}-${slugify(cleanName)}`;
      const rawStatus = row.Status || row.status || row.Done || '';
      const hasCheck =
        String(rawStatus).includes('✅') ||
        USER_MARKED_LESSONS.some((k) => lower.includes(k));

      const status = hasCheck ? 'Not started' : normalizeSheetStatus(rawStatus);
      const url =
        typeof (row.URL || row.url || row.Link) === 'string' &&
        (row.URL || row.url || row.Link).startsWith('https://')
          ? (row.URL || row.url || row.Link).trim()
          : null;

      ops.push({
        updateOne: {
          filter: { slug },
          update: {
            $setOnInsert: {
              slug,
              subject,
              name: cleanName,
              orderIndex: idx,
              sheetOrigin: sheetName,
              userMarkedLesson: hasCheck,
              status,
              resources: url
                ? [{ title: cleanName, source: sheetName, url, type: 'lesson' }]
                : [],
            },
          },
          upsert: true,
        },
      });
      summary.topicsProcessed += 1;
    });
  });

  if (ops.length > 0) {
    await Topic.bulkWrite(ops, { ordered: false });
  }

  return summary;
}
