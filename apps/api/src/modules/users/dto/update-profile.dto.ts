import { z } from 'zod';

export const updateProfileSchema = z.object({
  firstName: z.string().min(1).max(100).trim().optional(),
  lastName: z.string().min(1).max(100).trim().optional(),
  displayName: z.string().max(100).trim().optional(),
  bio: z.string().max(2000).optional(),
  avatarUrl: z.string().url().optional().nullable(),
  phone: z.string().max(20).optional(),
  language: z.string().max(10).optional(),
  currency: z.string().max(10).optional(),
  city: z.string().max(200).optional(),
  country: z.string().max(100).optional(),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
