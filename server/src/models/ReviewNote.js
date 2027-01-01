import mongoose from 'mongoose';
import { SUBJECTS } from './Task.js';

const reviewNoteSchema = new mongoose.Schema(
  {
    topicSlug: { type: String, default: '' },
    taskKey: { type: String, default: '' },
    dayNumber: { type: Number, default: null },
    subject: { type: String, enum: SUBJECTS, default: 'review' },
    title: { type: String, required: true, trim: true },
    content: { type: String, default: '' },
    nextReviewDate: { type: String, default: '' },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const ReviewNote =
  mongoose.models.ReviewNote || mongoose.model('ReviewNote', reviewNoteSchema);
