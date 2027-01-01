import { Plan } from '../models/Plan.js';
import { Task } from '../models/Task.js';
import { TaskProgress } from '../models/TaskProgress.js';

function taskSignature(t) {
  return JSON.stringify({
    subject: t.subject,
    topic: t.topic,
    type: t.type,
    title: t.title,
    source: t.source,
    url: t.url ?? null,
    minutes: t.minutes,
    lessonNumber: t.lessonNumber ?? null,
    startSeconds: t.startSeconds ?? null,
    endSeconds: t.endSeconds ?? null,
    problemRef: t.problemRef ?? null,
    questions: t.questions ?? [],
  });
}

export async function previewImport(plans) {
  const dayNumbers = plans.map((p) => p.dayNumber);
  const existingPlans = await Plan.find({ dayNumber: { $in: dayNumbers } }).lean();
  const existingTasks = await Task.find({ dayNumber: { $in: dayNumbers } }).lean();

  const planByDay = new Map(existingPlans.map((p) => [p.dayNumber, p]));
  const taskByKey = new Map(
    existingTasks.map((t) => [`${t.dayNumber}:${t.taskKey}`, t])
  );

  let newDays = 0;
  let updatedDays = 0;
  let newTasks = 0;
  let updatedTasks = 0;
  let unchangedTasks = 0;

  const planPreviews = plans.map((plan) => {
    const prevPlan = planByDay.get(plan.dayNumber);
    const dayStatus = !prevPlan
      ? 'new'
      : prevPlan.title !== plan.title || prevPlan.planDate !== plan.planDate
      ? 'updated'
      : 'unchanged';

    if (dayStatus === 'new') newDays += 1;
    else if (dayStatus === 'updated') updatedDays += 1;

    const tasks = plan.tasks.map((t) => {
      const prevTask = taskByKey.get(`${plan.dayNumber}:${t.taskKey}`);
      let change = 'new';
      if (prevTask) {
        change = taskSignature(prevTask) === taskSignature(t) ? 'unchanged' : 'updated';
      }
      if (change === 'new') newTasks += 1;
      else if (change === 'updated') updatedTasks += 1;
      else unchangedTasks += 1;

      return {
        taskKey: t.taskKey,
        title: t.title,
        subject: t.subject,
        type: t.type,
        minutes: t.minutes,
        change,
      };
    });

    return {
      dayNumber: plan.dayNumber,
      planDate: plan.planDate,
      title: plan.title,
      phase: plan.phase,
      dayStatus,
      tasks,
    };
  });

  return {
    summary: {
      daysCount: plans.length,
      tasksCount: plans.reduce((sum, p) => sum + p.tasks.length, 0),
      newDays,
      updatedDays,
      newTasks,
      updatedTasks,
      unchangedTasks,
    },
    plans: planPreviews,
  };
}

export async function applyImport(plans, { source = 'import' } = {}) {
  const planOps = [];
  const taskOps = [];
  const progressOps = [];

  for (const plan of plans) {
    planOps.push({
      updateOne: {
        filter: { dayNumber: plan.dayNumber },
        update: {
          $set: {
            schemaVersion: plan.schemaVersion,
            planDate: plan.planDate,
            dayNumber: plan.dayNumber,
            title: plan.title,
            phase: plan.phase || (plan.dayNumber <= 45 ? 'core-45' : 'extension'),
            source,
          },
        },
        upsert: true,
      },
    });

    plan.tasks.forEach((task, idx) => {
      taskOps.push({
        updateOne: {
          filter: { dayNumber: plan.dayNumber, taskKey: task.taskKey },
          update: {
            $set: {
              dayNumber: plan.dayNumber,
              taskKey: task.taskKey,
              planDate: plan.planDate,
              subject: task.subject,
              topic: task.topic,
              type: task.type,
              title: task.title,
              source: task.source,
              url: task.url ?? null,
              minutes: task.minutes,
              lessonNumber: task.lessonNumber ?? null,
              startSeconds: task.startSeconds ?? null,
              endSeconds: task.endSeconds ?? null,
              problemRef: task.problemRef ?? null,
              questions: task.questions ?? [],
              orderIndex: idx,
            },
          },
          upsert: true,
        },
      });

      progressOps.push({
        updateOne: {
          filter: { dayNumber: plan.dayNumber, taskKey: task.taskKey },
          update: {
            $setOnInsert: {
              dayNumber: plan.dayNumber,
              taskKey: task.taskKey,
              status: 'Not started',
              watched: false,
            },
          },
          upsert: true,
        },
      });
    });
  }

  if (planOps.length) await Plan.bulkWrite(planOps, { ordered: false });
  if (taskOps.length) await Task.bulkWrite(taskOps, { ordered: false });
  if (progressOps.length) await TaskProgress.bulkWrite(progressOps, { ordered: false });

  return {
    importedDays: plans.length,
    importedTasks: taskOps.length,
  };
}
