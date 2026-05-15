import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { User, Property, Booking, Review, Wishlist, Notification, Conversation, Message } from '@/types';
import type { PaginatedData, CursorPaginationParams } from '@/types/api';
import type { PropertySearchParams } from '@/types/property';

function normalizeProperty(p: any): Property {
  if (!p) return p;
  
  // Normalize amenities structure: handle both nested (PropertyAmenity[]) and flat (Amenity[]) formats
  if (p.amenities && Array.isArray(p.amenities) && p.amenities.length > 0) {
    // Check if first element has nested .amenity (PropertyAmenity structure)
    if (p.amenities[0]?.amenity && typeof p.amenities[0].amenity === 'object') {
      p.amenities = p.amenities.map((pa: any) => pa.amenity).filter(Boolean);
    }
  }
  
  // Ensure amenities is always an array
  if (!p.amenities || !Array.isArray(p.amenities)) {
    p.amenities = [];
  }
  
  // Ensure media is always an array
  if (!p.media || !Array.isArray(p.media)) {
    p.media = [];
  }
  
  // Convert numeric strings to numbers for prices
  if (typeof p.basePrice === 'string') {
    p.basePrice = parseFloat(p.basePrice) || 0;
  }
  if (typeof p.cleaningFee === 'string') {
    p.cleaningFee = parseFloat(p.cleaningFee) || 0;
  }
  
  return p as Property;
}

function normalizeProperties(items: any[]): Property[] {
  if (!Array.isArray(items)) {
    console.warn('normalizeProperties received non-array:', items);
    return [];
  }
  return items.map(normalizeProperty).filter((p: any) => p != null);
}

// ─── Auth ────────────────────────────────────────────────

export function useCurrentUser() {
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => api.get<User>('/users/me'),
    retry: false,
    staleTime: 2 * 60 * 1000,
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<{ firstName: string; lastName: string; bio: string; avatarUrl: string }>) =>
      api.patch<User>('/users/profile', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
  });
}

// ─── Properties ──────────────────────────────────────────

export function useProperties(params?: PropertySearchParams) {
  return useInfiniteQuery({
    queryKey: ['properties', params],
    queryFn: async ({ pageParam }) => {
      const result = await api.getPaginated<any>('/properties/search', {
        ...params,
        cursor: pageParam as string | undefined,
      });
      
      // Normalize items in the paginated response
      return {
        ...result,
        items: normalizeProperties(result.items || []),
      };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.cursor : undefined),
  });
}

export function useProperty(slug: string) {
  return useQuery({
    queryKey: ['properties', slug],
    queryFn: async () => normalizeProperty(await api.get<any>(`/properties/slug/${slug}`)),
    enabled: !!slug,
  });
}

export function usePropertyById(id: string) {
  return useQuery({
    queryKey: ['properties', 'by-id', id],
    queryFn: async () => normalizeProperty(await api.get<any>(`/properties/${id}`)),
    enabled: !!id,
  });
}

export function useHostProperties() {
  return useQuery({
    queryKey: ['properties', 'host'],
    queryFn: async () => {
      const result = await api.get<any[]>('/users/me/properties');
      // Normalize the properties array
      return normalizeProperties(Array.isArray(result) ? result : []);
    },
  });
}

export function useCreateProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post<Property>('/properties', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['properties'] }),
  });
}

export function useUpdateProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      api.patch<Property>(`/properties/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['properties'] }),
  });
}

export function usePublishProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<Property>(`/properties/${id}/publish`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['properties'] }),
  });
}

export function useUnpublishProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<Property>(`/properties/${id}/unpublish`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['properties'] }),
  });
}

export function useDeleteProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/properties/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['properties'] }),
  });
}

// ─── Bookings ────────────────────────────────────────────

export function useBookings(params?: CursorPaginationParams) {
  return useInfiniteQuery({
    queryKey: ['bookings', params],
    queryFn: ({ pageParam }) =>
      api.getPaginated<Booking>('/bookings', {
        ...params,
        cursor: pageParam as string | undefined,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.cursor : undefined),
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      propertyId: string;
      checkIn: string;
      checkOut: string;
      guests: number;
    }) => api.post<Booking>('/bookings', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      api.post<Booking>(`/bookings/${id}/cancel`, { reason }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

// ─── Reviews ─────────────────────────────────────────────

export function usePropertyReviews(propertyId: string) {
  return useQuery({
    queryKey: ['reviews', 'property', propertyId],
    queryFn: () => api.get<Review[]>(`/reviews/property/${propertyId}`),
    enabled: !!propertyId,
  });
}

export function useCreateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      bookingId: string;
      overallRating: number;
      comment: string;
    }) => api.post<Review>('/reviews', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  });
}

// ─── Messages ────────────────────────────────────────────

export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: () => api.get<any[]>('/messages/conversations'),
  });
}

export function useConversationMessages(conversationId: string) {
  return useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => api.get<any>(`/messages/conversations/${conversationId}`),
    enabled: !!conversationId,
  });
}

export function useHostBookings() {
  return useQuery({
    queryKey: ['bookings', 'host'],
    queryFn: () => api.get<any[]>('/bookings/host'),
  });
}

export function useConversation(id: string) {
  return useInfiniteQuery({
    queryKey: ['messages', id],
    queryFn: ({ pageParam }) =>
      api.getPaginated<Message>(`/messages/conversations/${id}`, {
        cursor: pageParam as string | undefined,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.cursor : undefined),
    enabled: !!id,
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      conversationId,
      content,
    }: {
      conversationId: string;
      content: string;
    }) =>
      api.post<Message>(`/messages/conversations/${conversationId}`, { content }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['messages'] }),
  });
}

// ─── Wishlists ───────────────────────────────────────────

export function useWishlists() {
  return useQuery({
    queryKey: ['wishlists'],
    queryFn: () => api.get<Wishlist[]>('/wishlists'),
  });
}

export function useCreateWishlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; isPublic?: boolean }) =>
      api.post<Wishlist>('/wishlists', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wishlists'] }),
  });
}

export function useWishlist(id: string) {
  return useQuery({
    queryKey: ['wishlists', id],
    queryFn: () => api.get<Wishlist>(`/wishlists/${id}`),
    enabled: !!id,
  });
}

export function useAddWishlistItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ wishlistId, propertyId }: { wishlistId: string; propertyId: string }) =>
      api.post(`/wishlists/${wishlistId}/items`, { propertyId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wishlists'] });
    },
  });
}

export function useRemoveWishlistItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ wishlistId, propertyId }: { wishlistId: string; propertyId: string }) =>
      api.delete(`/wishlists/${wishlistId}/items/${propertyId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wishlists'] });
    },
  });
}

// ─── Notifications ───────────────────────────────────────

export function useNotifications(params?: CursorPaginationParams) {
  return useInfiniteQuery({
    queryKey: ['notifications', params],
    queryFn: ({ pageParam }) =>
      api.getPaginated<Notification>('/notifications', {
        ...params,
        cursor: pageParam as string | undefined,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.cursor : undefined),
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: () => api.get<{ count: number }>('/notifications/unread-count'),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/notifications/mark-all-read'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

// ─── Checkout ──────────────────────────────────────────

export function useCheckoutData(params: {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
}) {
  return useQuery({
    queryKey: ['checkout', params],
    queryFn: () => api.get<any>('/bookings/checkout-data', params as any),
    enabled: !!params.propertyId && !!params.checkIn && !!params.checkOut,
  });
}

export function useCreateCheckout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      propertyId: string;
      checkIn: string;
      checkOut: string;
      guestsCount: number;
      paymentMethod: string;
    }) => api.post<any>('/bookings/checkout', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

// ─── Media ─────────────────────────────────────────────

export function useUploadMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ propertyId, file }: { propertyId: string; file: File }) => {
      const fd = new FormData();
      fd.append('file', file);
      return api.upload<any>(`/media/upload/${propertyId}`, fd);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

export function useDeleteMedia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mediaId: string) => api.delete(`/media/${mediaId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['properties'] });
    },
  });
}

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get<any>('/admin/stats'),
  });
}
