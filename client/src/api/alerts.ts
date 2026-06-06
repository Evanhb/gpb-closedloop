import apiClient from './client';
import type { Alert, AlertFilter, PaginatedData, ApiResponse } from '../types';

export const alertApi = {
  list: (filter?: AlertFilter) =>
    apiClient.get<ApiResponse<PaginatedData<Alert>>>('/alerts', { params: filter }),

  unreadCount: () =>
    apiClient.get<ApiResponse<{ count: number }>>('/alerts/unread-count'),

  markRead: (id: string) =>
    apiClient.patch<ApiResponse<null>>(`/alerts/${id}/read`),

  markAllRead: () =>
    apiClient.patch<ApiResponse<null>>('/alerts/read-all'),
};
