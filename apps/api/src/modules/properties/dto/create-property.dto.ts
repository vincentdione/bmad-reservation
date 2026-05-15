import { z } from 'zod';

export const createPropertySchema = z.object({
  title: z.string().min(10, 'Titre trop court (10 caractères min)').max(200),
  description: z.string().min(50, 'Description trop courte').max(5000),
  propertyType: z.enum(['apartment', 'house', 'villa', 'studio', 'room', 'guesthouse']),
  roomType: z.enum(['entire_place', 'private_room', 'shared_room']),
  maxGuests: z.coerce.number().int().min(1).max(50),
  bedrooms: z.coerce.number().int().min(0).max(50),
  beds: z.coerce.number().int().min(0).max(100),
  bathrooms: z.coerce.number().int().min(0).max(50),
  address: z.string().min(5).max(500),
  city: z.string().min(1).max(200),
  country: z.string().min(2).max(2).default('SN'),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  basePrice: z.coerce.number().positive('Le prix doit être positif'),
  cleaningFee: z.coerce.number().min(0).optional(),
  securityDeposit: z.coerce.number().min(0).optional(),
  cancellationPolicy: z.enum(['FLEXIBLE', 'MODERATE', 'STRICT', 'SUPER_STRICT']).default('FLEXIBLE'),
  instantBook: z.boolean().default(false),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/).default('15:00'),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/).default('11:00'),
  amenityIds: z.array(z.string().uuid()).min(1, 'Au moins un équipement').optional(),
});

export type CreatePropertyDto = z.infer<typeof createPropertySchema>;
