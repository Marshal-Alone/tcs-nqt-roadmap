import mongoose from 'mongoose';

export const TASK_STATUSES = [
  'Not started',
  'Learning',
  'Attempted',
  'Solved',
  'Revisit',
];

const answerEntrySchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    userAnswer: { type: String, default: '' },
    correct: { type: Boolean, default: false },
  },
  { _id: false }
);

const taskProgressSchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, required: true, min: 1 },
    taskKey: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'Not started',
    },
    watched: { type: Boolean, default: false },
    watchedSeconds: { type: Number, default: 0, min: 0 },
    actualMinutes: { type: Number, default: 0, min: 0 },
    attemptedCount: { type: Number, default: 0, min: 0 },
    correctCount: { type: Number, default: 0, min: 0 },
    answers: { type: [answerEntrySchema], default: [] },
    notes: { type: String, default: '' },
    codeDraft: { type: String, default: '' },
    testCases: { type: String, default: '' },
    timeComplexity: { type: String, default: '' },
    spaceComplexity: { type: String, default: '' },
    difficulty: {
      type: String,
      enum: ['', 'Easy', 'Medium', 'Hard'],
      default: '',
    },
    reviewDate: { type: String, default: '' },
    lastStudiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

taskProgressSchema.index({ dayNumber: 1, taskKey: 1 }, { unique: true });
taskProgressSchema.index({ status: 1 });

export const TaskProgress =
  mongoose.models.TaskProgress || mongoose.model('TaskProgress', taskProgressSchema);
