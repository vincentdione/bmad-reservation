import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z.string().email('Email invalide').max(255),
    password: z
      .string()
      .min(8, '8 caractères minimum')
      .max(128)
      .regex(/[A-Z]/, 'Doit contenir une majuscule')
      .regex(/[a-z]/, 'Doit contenir une minuscule')
      .regex(/[0-9]/, 'Doit contenir un chiffre'),
    confirmPassword: z.string(),
    firstName: z.string().min(1).max(100).trim(),
    lastName: z.string().min(1).max(100).trim(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  });

export type RegisterDto = z.infer<typeof registerSchema>;
