export type PropertyStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'PUBLISHED'
  | 'UNPUBLISHED'
  | 'SUSPENDED'
  | 'REJECTED';

export type CancellationPolicy =
  | 'FLEXIBLE'
  | 'MODERATE'
  | 'STRICT'
  | 'SUPER_STRICT';

export interface PropertyMedia {
  id: string;
  propertyId: string;
  url: string;
  blurHash: string | null;
  alt: string | null;
  width: number | null;
  height: number | null;
  size: number | null;
  mimeType: string;
  isCover: boolean;
  sortOrder: number;
  isVideo: boolean;
  createdAt: string;
}

export interface Amenity {
  id: string;
  name: string;
  nameFr: string | null;
  icon: string | null;
  category: string | null;
}

export interface Property {
  id: string;
  ownerId: string;
  status: PropertyStatus;
  slug: string;
  title: string;
  description: string;
  propertyType: string;
  roomType: string;
  maxGuests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  address: string;
  apartment: string | null;
  city: string;
  stateProvince: string | null;
  zipCode: string | null;
  country: string;
  lat: number | null;
  lng: number | null;
  basePrice: number;
  currency: string;
  cleaningFee: number | null;
  securityDeposit: number | null;
  weekendPrice: number | null;
  weeklyDiscount: number | null;
  monthlyDiscount: number | null;
  minNights: number;
  maxNights: number | null;
  cancellationPolicy: CancellationPolicy;
  instantBook: boolean;
  selfCheckIn: boolean;
  checkInTime: string;
  checkOutTime: string;
  allowPets: boolean;
  allowSmoking: boolean;
  allowParties: boolean;
  allowChildren: boolean;
  houseRules: string | null;
  ratingAvg: number | null;
  reviewCount: number;
  viewsCount: number;
  bookingCount: number;
  wishlistCount: number;
  owner?: {
    id: string;
    email: string;
    role: string;
    profile: {
      displayName: string | null;
      avatarUrl: string | null;
      hostedSince: string | null;
      averageRating: number | null;
      totalReviews: number;
      isSuperhost: boolean;
    } | null;
  };
  media: PropertyMedia[];
  amenities: Amenity[];
  publishedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PropertySearchParams {
  city?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  minPrice?: number;
  maxPrice?: number;
  propertyType?: string;
  amenities?: string[];
  instantBook?: boolean;
  cursor?: string;
  limit?: number;
}
