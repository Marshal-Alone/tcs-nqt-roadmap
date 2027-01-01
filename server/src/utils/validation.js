import { z } from 'zod';
import { SUBJECTS, TASK_TYPES } from '../models/Task.js';
import { isValidIsoDate } from './dateUtils.js';

const UNSAFE_HTML_RE =
  /<\s*\/?\s*[a-zA-Z!][^>]*>|javascript:|data:text\/html|on\w+\s*=/i;

export function containsUnsafeHtml(value) {
  if (typeof value !== 'string') return false;
  return UNSAFE_HTML_RE.test(value);
}

function safeText(maxLen = 500) {
  return z
    .string()
    .trim()
    .min(1, 'Must not be empty')
    .max(maxLen, `Must be at most ${maxLen} characters`)
    .refine((val) => !containsUnsafeHtml(val), 'HTML or script-like content is not allowed');
}

const httpsUrlSchema = z
  .union([z.string().trim(), z.null()])
  .optional()
  .transform((val) => (val === undefined || val === '' ? null : val))
  .refine((val) => {
    if (val === null) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'URL must be null or a valid https:// URL');

const taskSchema = z
  .object({
    taskKey: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .regex(/^[a-zA-Z0-9_-]+$/, 'taskKey must contain only letters, numbers, _ or -'),
    subject: z.enum(SUBJECTS),
    topic: safeText(160),
    type: z.enum(TASK_TYPES),
    title: safeText(260),
    source: safeText(120),
    url: httpsUrlSchema,
    minutes: z.number().int().min(1).max(600),
    lessonNumber: z
      .union([z.string().trim().max(40), z.number().int().nonnegative(), z.null()])
      .optional()
      .transform((val) => (val === undefined || val === null ? null : String(val))),
    startSeconds: z.number().int().min(0).max(86400).nullable().optional(),
    endSeconds: z.number().int().min(0).max(86400).nullable().optional(),
    problemRef: z
      .union([safeText(120), z.null()])
      .optional()
      .transform((val) => (val === undefined ? null : val)),
    questions: z.array(safeText(400)).max(50).optional().default([]),
  })
  .superRefine((task, ctx) => {
    if (
      task.startSeconds !== undefined &&
      task.startSeconds !== null &&
      task.endSeconds !== undefined &&
      task.endSeconds !== null &&
      task.endSeconds < task.startSeconds
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endSeconds'],
        message: 'endSeconds must be greater than or equal to startSeconds',
      });
    }
  });

export const planSchema = z
  .object({
    schemaVersion: z.literal(1),
    planDate: z
      .string()
      .trim()
      .refine(isValidIsoDate, 'planDate must be a valid YYYY-MM-DD calendar date'),
    dayNumber: z.number().int().min(1).max(365),
    title: safeText(240),
    phase: z.enum(['core-45', 'extension']).optional(),
    tasks: z.array(taskSchema).min(1, 'Plan must include at least one task').max(100),
  })
  .superRefine((plan, ctx) => {
    const seen = new Set();
    plan.tasks.forEach((t, idx) => {
      if (seen.has(t.taskKey)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['tasks', idx, 'taskKey'],
          message: `Duplicate taskKey "${t.taskKey}" in day ${plan.dayNumber}`,
        });
      }
      seen.add(t.taskKey);
    });
  });

export function parseImportInput(rawInput) {
  let items = [];
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      throw new Error('Import payload is empty');
    }
    if (trimmed.length > 2 * 1024 * 1024) {
      throw new Error('Import payload exceeds 2 MB limit');
    }
    try {
      const parsed = JSON.parse(trimmed);
      items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.plans)
        ? parsed.plans
        : [parsed];
    } catch {
      const lines = trimmed
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (!lines.length) {
        throw new Error('Invalid JSON or JSONL payload');
      }
      items = lines.map((line, idx) => {
        try {
          return JSON.parse(line);
        } catch {
          throw new Error(`Invalid JSON on line ${idx + 1}`);
        }
      });
    }
  } else if (Array.isArray(rawInput)) {
    items = rawInput;
  } else if (rawInput && typeof rawInput === 'object') {
    items = Array.isArray(rawInput.plans) ? rawInput.plans : [rawInput];
  } else {
    throw new Error('Unsupported import payload type');
  }

  if (items.length === 0) {
    throw new Error('No plans found in import payload');
  }
  if (items.length > 180) {
    throw new Error('Too many plans in a single import (max 180)');
  }

  const validated = [];
  const seenDays = new Set();
  const errors = [];

  items.forEach((item, idx) => {
    const res = planSchema.safeParse(item);
    if (!res.success) {
      const firstIssue = res.error.issues[0];
      errors.push(
        `Plan #${idx + 1}: ${firstIssue.path.join('.') || 'root'} - ${firstIssue.message}`
      );
      return;
    }
    if (seenDays.has(res.data.dayNumber)) {
      errors.push(`Duplicate dayNumber ${res.data.dayNumber} in import payload`);
      return;
    }
    seenDays.add(res.data.dayNumber);
    validated.push({
      ...res.data,
      phase: res.data.phase || (res.data.dayNumber <= 45 ? 'core-45' : 'extension'),
    });
  });

  if (errors.length > 0) {
    const err = new Error(errors.join('; '));
    err.validationErrors = errors;
    err.statusCode = 400;
    throw err;
  }

  return validated;
}
