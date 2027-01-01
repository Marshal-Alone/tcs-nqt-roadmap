import mongoose from 'mongoose';

const planSchema = new mongoose.Schema(
  {
    schemaVersion: { type: Number, required: true, default: 1 },
    planDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    dayNumber: { type: Number, required: true, min: 1, unique: true },
    title: { type: String, required: true, trim: true },
    phase: {
      type: String,
      enum: ['core-45', 'extension'],
      default: 'core-45',
    },
    source: { type: String, default: 'import' },
  },
  { timestamps: true }
);

planSchema.index({ planDate: 1 });

export const Plan = mongoose.models.Plan || mongoose.model('Plan', planSchema);
