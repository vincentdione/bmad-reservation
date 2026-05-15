export type BookingStatus =
  | 'PENDING'
  | 'PRE_AUTHORIZED'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'COMPLETED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED'
  | 'DISPUTED'
  | 'NO_SHOW';

export interface Booking {
  id: string;
  propertyId: string;
  guestId: string;
  status: BookingStatus;
  bookingCode: string;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  nightsCount: number;
  nightlyPrice: number;
  cleaningFee: number | null;
  serviceFee: number;
  taxesAmount: number | null;
  subtotal: number;
  totalAmount: number;
  currency: string;
  discountAmount: number | null;
  cancellationPolicy: string;
  cancelledAt: string | null;
  cancelledBy: string | null;
  cancellationReason: string | null;
  refundAmount: number | null;
  confirmedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBookingDto {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  guestMessage?: string;
}
