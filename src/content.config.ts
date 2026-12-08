import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const hintSchema = z.object({
  en: z.string().min(1),
  zh: z.string().min(1).optional(),
});

const questionSchema = z
  .object({
    id: z.number().int().positive(),
    skill: z.string().min(1),
    question: z.string().min(1),
    options: z.array(z.string().min(1)).min(2).max(6),
    correctIndex: z.number().int().nonnegative(),
    hint: hintSchema.optional(),
    explanation: z.string().min(1),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    error: 'correctIndex must be less than the number of options',
    path: ['correctIndex'],
  });

const passageSchema = z.object({
  badge: z.string().min(1).default('Reading Text'),
  title: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).min(1),
});

const topic02Quizzes = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/data/topic-02/quizzes' }),
  schema: z
    .object({
      title: z.string().min(1),
      headerTitle: z.string().min(1).default('Reading Comprehension Quiz'),
      subtitle: z.string().min(1),
      level: z.string().min(1).default('High School English'),
      description: z.string().min(1),
      footerText: z
        .string()
        .min(1)
        .default('High School English Reading Comprehension • Interactive Practice'),
      passage: passageSchema.optional(),
      questions: z.array(questionSchema).min(1),
    })
    .superRefine((quiz, ctx) => {
      const seenIds = new Set<number>();
      quiz.questions.forEach((question, index) => {
        if (seenIds.has(question.id)) {
          ctx.addIssue({
            code: 'custom',
            message: `Duplicate question id: ${question.id}`,
            path: ['questions', index, 'id'],
          });
        }
        seenIds.add(question.id);
      });
    }),
});

export const collections = { topic02Quizzes };
