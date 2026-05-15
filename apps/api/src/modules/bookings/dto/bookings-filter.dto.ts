import { z } from 'zod';

export const bookingsFilterSchema = z.object({
  status: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(20),
  order: z.enum(['asc', 'desc']).default('desc'),
  propertyId: z.string().uuid().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
});

export type BookingsFilterDto = z.infer<typeof bookingsFilterSchema>;
