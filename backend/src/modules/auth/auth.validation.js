import { z } from 'zod';

export const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().email().max(255),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1),
  }),
};

// Refresh/logout accept the token from the body (falls back to cookie/header in
// the controller is not required — body keeps it simple and explicit).
export const refreshSchema = {
  body: z.object({
    refreshToken: z.string().min(1),
  }),
};
