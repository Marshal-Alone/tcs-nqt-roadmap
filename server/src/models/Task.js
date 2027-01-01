import mongoose from 'mongoose';

export const SUBJECTS = ['quant', 'di', 'reasoning', 'verbal', 'coding', 'review'];
export const TASK_TYPES = ['lesson', 'practice', 'coding', 'review', 'mock'];

const taskSchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, required: true, min: 1 },
    taskKey: { type: String, required: true, trim: true },
    planDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    subject: { type: String, required: true, enum: SUBJECTS },
    topic: { type: String, required: true, trim: true },
    type: { type: String, required: true, enum: TASK_TYPES },
    title: { type: String, required: true, trim: true },
    source: { type: String, required: true, trim: true },
    url: { type: String, default: null },
    minutes: { type: Number, required: true, min: 1 },
    lessonNumber: { type: String, default: null },
    startSeconds: { type: Number, default: null, min: 0 },
    endSeconds: { type: Number, default: null, min: 0 },
    problemRef: { type: String, default: null },
    questions: { type: [String], default: [] },
    orderIndex: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

taskSchema.index({ dayNumber: 1, taskKey: 1 }, { unique: true });
taskSchema.index({ planDate: 1, orderIndex: 1 });

export const Task = mongoose.models.Task || mongoose.model('Task', taskSchema);
