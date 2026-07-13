import { z } from 'zod';

export const listActivitySchema = {
  params: z.object({ projectId: z.coerce.number().int().positive() }),
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }),
};
