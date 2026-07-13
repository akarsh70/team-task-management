import { z } from 'zod';

const params = z.object({
  projectId: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export const listCommentsSchema = {
  params,
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }),
};

export const createCommentSchema = {
  params,
  body: z.object({
    body: z.string().trim().min(1).max(5000),
  }),
};
