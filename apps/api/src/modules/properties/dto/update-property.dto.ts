import { z } from 'zod';

export const updatePropertySchema = z.object({
  title: z.string().min(10).max(200).optional(),
  description: z.string().min(50).max(5000).optional(),
  propertyType: z.enum(['apartment', 'house', 'villa', 'studio', 'room', 'guesthouse']).optional(),
  roomType: z.enum(['entire_place', 'private_room', 'shared_room']).optional(),
  maxGuests: z.coerce.number().int().min(1).max(50).optional(),
  bedrooms: z.coerce.number().int().min(0).max(50).optional(),
  beds: z.coerce.number().int().min(0).max(100).optional(),
  bathrooms: z.coerce.number().int().min(0).max(50).optional(),
  address: z.string().min(5).max(500).optional(),
  city: z.string().min(1).max(200).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  basePrice: z.coerce.number().positive().optional(),
  cleaningFee: z.coerce.number().min(0).optional().nullable(),
  securityDeposit: z.coerce.number().min(0).optional().nullable(),
  cancellationPolicy: z.enum(['FLEXIBLE', 'MODERATE', 'STRICT', 'SUPER_STRICT']).optional(),
  instantBook: z.boolean().optional(),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  allowPets: z.boolean().optional(),
  allowSmoking: z.boolean().optional(),
  allowParties: z.boolean().optional(),
  allowChildren: z.boolean().optional(),
  houseRules: z.string().max(2000).optional(),
  amenityIds: z.array(z.string().uuid()).optional(),
});

export type UpdatePropertyDto = z.infer<typeof updatePropertySchema>;
