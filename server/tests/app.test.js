import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { parseImportInput } from '../src/utils/validation.js';
import {
  getLast7DaysKolkata,
  getTodayKolkata,
  isValidIsoDate,
} from '../src/utils/dateUtils.js';

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/tcs_prep_tracker_test';

let app;

before(async () => {
  process.env.APP_PASSWORD = 'test-secret-password';
  process.env.AUTH_SECRET = 'test-hmac-secret-32-chars-minimum';
  await mongoose.connect(TEST_MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.dropDatabase();
  app = createApp();
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Date utilities (Asia/Kolkata)', () => {
  it('validates calendar dates strictly', () => {
    assert.equal(isValidIsoDate('2027-01-01'), true);
    assert.equal(isValidIsoDate('2027-02-28'), true);
    assert.equal(isValidIsoDate('2027-02-29'), false);
    assert.equal(isValidIsoDate('2027-02-30'), false);
    assert.equal(isValidIsoDate('01-01-2027'), false);
  });

  it('computes today and 7-day window in Asia/Kolkata', () => {
    const sampleUtc = new Date('2027-01-10T20:00:00.000Z'); // 2027-01-11 01:30 IST
    const kolkataDay = getTodayKolkata(sampleUtc);
    assert.equal(kolkataDay, '2027-01-11');
    const last7 = getLast7DaysKolkata(kolkataDay);
    assert.equal(last7.length, 7);
    assert.equal(last7[0], '2027-01-05');
    assert.equal(last7[6], '2027-01-11');
  });
});

describe('Import validation', () => {
  it('rejects invalid dates, unsafe URLs, HTML, end<start, and duplicate taskKeys', () => {
    assert.throws(
      () =>
        parseImportInput({
          schemaVersion: 1,
          planDate: '2027-02-30',
          dayNumber: 1,
          title: 'Bad date',
          tasks: [
            {
              taskKey: 't1',
              subject: 'quant',
              topic: 'Fractions',
              type: 'lesson',
              title: 'Intro',
              source: 'Khan',
              url: null,
              minutes: 10,
            },
          ],
        }),
      /planDate/
    );

    assert.throws(
      () =>
        parseImportInput({
          schemaVersion: 1,
          planDate: '2027-01-01',
          dayNumber: 1,
          title: 'Bad URL',
          tasks: [
            {
              taskKey: 't1',
              subject: 'quant',
              topic: 'Fractions',
              type: 'lesson',
              title: 'Intro',
              source: 'Khan',
              url: 'javascript:alert(1)',
              minutes: 10,
            },
          ],
        }),
      /https/
    );

    assert.throws(
      () =>
        parseImportInput({
          schemaVersion: 1,
          planDate: '2027-01-01',
          dayNumber: 1,
          title: '<script>alert(1)</script>',
          tasks: [
            {
              taskKey: 't1',
              subject: 'quant',
              topic: 'Fractions',
              type: 'lesson',
              title: 'Intro',
              source: 'Khan',
              url: null,
              minutes: 10,
            },
          ],
        }),
      /HTML/
    );

    assert.throws(
      () =>
        parseImportInput({
          schemaVersion: 1,
          planDate: '2027-01-01',
          dayNumber: 1,
          title: 'End before start',
          tasks: [
            {
              taskKey: 't1',
              subject: 'quant',
              topic: 'Fractions',
              type: 'lesson',
              title: 'Intro',
              source: 'Khan',
              url: null,
              minutes: 10,
              startSeconds: 100,
              endSeconds: 50,
            },
          ],
        }),
      /endSeconds/
    );

    assert.throws(
      () =>
        parseImportInput({
          schemaVersion: 1,
          planDate: '2027-01-01',
          dayNumber: 1,
          title: 'Duplicate keys',
          tasks: [
            {
              taskKey: 'dup',
              subject: 'quant',
              topic: 'Fractions',
              type: 'lesson',
              title: 'A',
              source: 'Khan',
              url: null,
              minutes: 10,
            },
            {
              taskKey: 'dup',
              subject: 'quant',
              topic: 'Fractions',
              type: 'lesson',
              title: 'B',
              source: 'Khan',
              url: null,
              minutes: 10,
            },
          ],
        }),
      /Duplicate taskKey/
    );
  });

  it('accepts numeric lessonNumber and coerces to string', () => {
    const parsed = parseImportInput({
      schemaVersion: 1,
      planDate: '2027-01-01',
      dayNumber: 1,
      title: 'Valid day',
      tasks: [
        {
          taskKey: 'd01-test',
          subject: 'coding',
          topic: 'Java',
          type: 'lesson',
          title: 'Loops',
          source: 'Apna College',
          url: null,
          lessonNumber: 120,
          minutes: 5,
        },
      ],
    });
    assert.equal(parsed[0].tasks[0].lessonNumber, '120');
  });
});

describe('API auth, duplicate imports, progress preservation, and accuracy', () => {
  const agent = () => request.agent(app);

  it('blocks unauthenticated requests when APP_PASSWORD is set', async () => {
    const res = await request(app).get('/api/dashboard');
    assert.equal(res.status, 401);
  });

  it('preserves progress and Java code drafts on re-import and calculates accuracy', async () => {
    const authed = agent();
    const loginRes = await authed
      .post('/api/auth/login')
      .send({ password: 'test-secret-password' });
    assert.equal(loginRes.status, 200);

    const day1Payload = {
      schemaVersion: 1,
      planDate: '2027-01-01',
      dayNumber: 1,
      title: 'Day 1 Initial',
      tasks: [
        {
          taskKey: 'd01-q1',
          subject: 'quant',
          topic: 'Fractions',
          type: 'practice',
          title: 'Fractions Practice',
          source: 'Foundation',
          url: null,
          minutes: 20,
        },
        {
          taskKey: 'd01-c1',
          subject: 'coding',
          topic: 'Number logic',
          type: 'coding',
          title: 'Palindrome Number',
          source: 'TUF NQT',
          url: 'https://leetcode.com/problems/palindrome-number/',
          minutes: 25,
        },
      ],
    };

    const previewRes = await authed
      .post('/api/import/preview')
      .send({ payload: day1Payload });
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.body.summary.newDays, 1);
    assert.equal(previewRes.body.summary.newTasks, 2);

    const applyRes = await authed
      .post('/api/import/apply')
      .send({ payload: day1Payload });
    assert.equal(applyRes.status, 200);

    // Dashboard starts with null accuracy when no attempts exist
    const dashBefore = await authed.get('/api/dashboard');
    assert.equal(dashBefore.status, 200);
    assert.equal(dashBefore.body.accuracy, null);

    // Record progress + code draft + attempts
    const planRes = await authed.get('/api/plans/1');
    const qTask = planRes.body.tasks.find((t) => t.taskKey === 'd01-q1');
    const cTask = planRes.body.tasks.find((t) => t.taskKey === 'd01-c1');

    const badScore = await authed
      .patch(`/api/tasks/${qTask._id}/progress`)
      .send({ attemptedCount: 5, correctCount: 6 });
    assert.equal(badScore.status, 400);

    await authed.patch(`/api/tasks/${qTask._id}/progress`).send({
      status: 'Solved',
      attemptedCount: 5,
      correctCount: 4,
      actualMinutes: 18,
      notes: 'Missed 0.35 conversion once',
    });

    await authed.patch(`/api/tasks/${cTask._id}/progress`).send({
      status: 'Solved',
      codeDraft: 'class Solution { public boolean isPalindrome(int x) { return x >= 0; } }',
      timeComplexity: 'O(log n)',
    });

    // Re-import Day 1 with updated title
    const updatedPayload = {
      ...day1Payload,
      title: 'Day 1 Updated Title',
      tasks: day1Payload.tasks.map((t) => ({
        ...t,
        title: `${t.title} v2`,
      })),
    };
    const rePreview = await authed
      .post('/api/import/preview')
      .send({ payload: updatedPayload });
    assert.equal(rePreview.body.summary.updatedDays, 1);
    assert.equal(rePreview.body.summary.updatedTasks, 2);

    await authed.post('/api/import/apply').send({ payload: updatedPayload });

    const afterPlan = await authed.get('/api/plans/1');
    assert.equal(afterPlan.body.plan.title, 'Day 1 Updated Title');
    const afterQ = afterPlan.body.tasks.find((t) => t.taskKey === 'd01-q1');
    const afterC = afterPlan.body.tasks.find((t) => t.taskKey === 'd01-c1');

    assert.equal(afterQ.title, 'Fractions Practice v2');
    assert.equal(afterQ.progress.status, 'Solved');
    assert.equal(afterQ.progress.notes, 'Missed 0.35 conversion once');
    assert.equal(afterC.progress.codeDraft.includes('isPalindrome'), true);

    const dashAfter = await authed.get('/api/dashboard');
    assert.equal(dashAfter.body.accuracy, 80);
    assert.equal(dashAfter.body.solvedProblems, 1);
  });
});
