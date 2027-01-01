import mongoose from 'mongoose';
import { SUBJECTS } from './Task.js';

const attemptSchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, default: null },
    taskKey: { type: String, default: null },
    topicSlug: { type: String, default: '' },
    subject: { type: String, required: true, enum: SUBJECTS },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    attempted: { type: Number, required: true, min: 0 },
    correct: { type: Number, required: true, min: 0 },
    minutesSpent: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

attemptSchema.index({ date: 1, subject: 1 });

export const Attempt = mongoose.models.Attempt || mongoose.model('Attempt', attemptSchema);
