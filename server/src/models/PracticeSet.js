import mongoose from 'mongoose';

const questionItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    prompt: { type: String, required: true },
    answer: { type: String, required: true },
    explanation: { type: String, default: '' },
  },
  { _id: false }
);

const practiceSetSchema = new mongoose.Schema(
  {
    setId: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ['quant', 'reasoning', 'verbal', 'edge', 'weekly', 'mock'],
      required: true,
    },
    source: { type: String, default: 'TCS Prep Set' },
    items: { type: [questionItemSchema], default: [] },
  },
  { timestamps: true }
);

export const PracticeSet =
  mongoose.models.PracticeSet || mongoose.model('PracticeSet', practiceSetSchema);
