export interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiError {
  success: false;
  statusCode: number;
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedData<T> {
  items: T[];
  total: number;
  hasMore: boolean;
  cursor?: string;
}

export interface CursorPaginationParams {
  cursor?: string;
  limit?: number;
}

export interface OffsetPaginationParams {
  page?: number;
  limit?: number;
}
