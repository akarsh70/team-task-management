import { z } from 'zod';

const role = z.enum(['admin', 'manager', 'member']);

export const idParam = {
  params: z.object({ projectId: z.coerce.number().int().positive() }),
};

export const createProjectSchema = {
  body: z.object({
    name: z.string().trim().min(1).max(160),
    description: z.string().trim().max(2000).optional().nullable(),
  }),
};

export const updateProjectSchema = {
  params: idParam.params,
  body: z.object({
    name: z.string().trim().min(1).max(160),
    description: z.string().trim().max(2000).optional().nullable(),
  }),
};

export const listProjectsSchema = {
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }),
};

export const inviteMemberSchema = {
  params: idParam.params,
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
    role,
  }),
};

export const memberParam = {
  params: z.object({
    projectId: z.coerce.number().int().positive(),
    userId: z.coerce.number().int().positive(),
  }),
};

export const updateMemberRoleSchema = {
  params: memberParam.params,
  body: z.object({ role }),
};
