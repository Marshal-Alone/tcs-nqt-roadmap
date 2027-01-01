import mongoose from 'mongoose';
import { SUBJECTS } from './Task.js';
import { TASK_STATUSES } from './TaskProgress.js';

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    source: { type: String, required: true, trim: true },
    url: { type: String, default: null },
    lessonNumber: { type: String, default: null },
    durationSeconds: { type: Number, default: null },
    type: { type: String, default: 'lesson' },
  },
  { _id: false }
);

const practiceSetRefSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    source: { type: String, required: true, trim: true },
    url: { type: String, default: null },
    sheetName: { type: String, default: '' },
    questionCount: { type: Number, default: null },
    problemRef: { type: String, default: null },
  },
  { _id: false }
);

const topicSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    subject: { type: String, required: true, enum: SUBJECTS },
    name: { type: String, required: true, trim: true },
    orderIndex: { type: Number, default: 0 },
    prerequisites: { type: [String], default: [] },
    resources: { type: [resourceSchema], default: [] },
    practiceSets: { type: [practiceSetRefSchema], default: [] },
    sheetOrigin: { type: String, default: 'Curriculum' },
    userMarkedLesson: { type: Boolean, default: false },
    status: { type: String, enum: TASK_STATUSES, default: 'Not started' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

topicSchema.index({ subject: 1, orderIndex: 1 });

export const Topic = mongoose.models.Topic || mongoose.model('Topic', topicSchema);
