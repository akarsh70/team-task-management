import { z } from 'zod';

const statusEnum = z.enum(['todo', 'in_progress', 'review', 'done']);
const priorityEnum = z.enum(['low', 'medium', 'high', 'urgent']);

const projectParam = z.object({ projectId: z.coerce.number().int().positive() });
const taskParam = z.object({
  projectId: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export const createTaskSchema = {
  params: projectParam,
  body: z.object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(5000).optional().nullable(),
    status: statusEnum.optional(),
    priority: priorityEnum.optional(),
    assigneeId: z.coerce.number().int().positive().optional().nullable(),
    dueDate: z.coerce.date().optional().nullable(),
  }),
};

export const updateTaskSchema = {
  params: taskParam,
  body: z
    .object({
      title: z.string().trim().min(1).max(200).optional(),
      description: z.string().trim().max(5000).optional().nullable(),
      priority: priorityEnum.optional(),
      dueDate: z.coerce.date().optional().nullable(),
    })
    .refine((v) => Object.keys(v).length > 0, { message: 'No fields to update' }),
};

export const assignTaskSchema = {
  params: taskParam,
  body: z.object({
    assigneeId: z.coerce.number().int().positive().nullable(),
  }),
};

export const moveTaskSchema = {
  params: taskParam,
  body: z.object({
    status: statusEnum.optional(),
    position: z.coerce.number().int().min(0),
  }),
};

export const taskIdParam = { params: taskParam };

export const listTasksSchema = {
  params: projectParam,
  query: z.object({
    status: statusEnum.optional(),
    // 'none' filters unassigned tasks; a number filters by that assignee.
    assigneeId: z.union([z.literal('none'), z.coerce.number().int().positive()]).optional(),
    priority: priorityEnum.optional(),
    search: z.string().trim().max(200).optional(),
    sort: z.enum(['created_at', 'updated_at', 'due_date', 'priority', 'title', 'position']).optional(),
    order: z.enum(['asc', 'desc']).optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }),
};
