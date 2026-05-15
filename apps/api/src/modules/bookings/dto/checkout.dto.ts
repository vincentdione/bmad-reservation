import { z } from 'zod';

export const checkoutSchema = z.object({
  propertyId: z.string().uuid(),
  checkIn: z.coerce.date(),
  checkOut: z.coerce.date(),
  guestsCount: z.coerce.number().int().min(1).max(50),
  paymentOption: z.enum(['PAY_NOW', 'PAY_ON_ARRIVAL']),
  paymentMethod: z.enum(['BANK_CARD', 'WAVE', 'ORANGE_MONEY', 'FREE_MONEY', 'PAY_ON_SITE']).optional(),
  phoneNumber: z.string().optional(),
  message: z.string().max(2000).optional(),
});

export type CheckoutDto = z.infer<typeof checkoutSchema>;
