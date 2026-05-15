export type ReviewStatus = 'PENDING' | 'PUBLISHED' | 'HIDDEN' | 'REMOVED_BY_ADMIN';

export interface Review {
  id: string;
  bookingId: string;
  authorId: string;
  targetId: string;
  propertyId: string | null;
  reviewType: string;
  status: ReviewStatus;
  accuracy: number | null;
  communication: number | null;
  cleanliness: number | null;
  location: number | null;
  checkIn: number | null;
  value: number | null;
  overallRating: number;
  title: string | null;
  comment: string;
  hostReply: string | null;
  hostRepliedAt: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReviewDto {
  bookingId: string;
  overallRating: number;
  comment: string;
  title?: string;
  accuracy?: number;
  communication?: number;
  cleanliness?: number;
  location?: number;
  checkIn?: number;
  value?: number;
}
