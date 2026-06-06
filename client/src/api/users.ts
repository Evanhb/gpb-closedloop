import apiClient from './client';
import type { User, CreateUserDTO, UpdateUserDTO, UserFilter, PaginatedData, ApiResponse } from '../types';

export const userApi = {
  list: (filter?: UserFilter) =>
    apiClient.get<ApiResponse<PaginatedData<User>>>('/users', { params: filter }),

  getById: (id: string) =>
    apiClient.get<ApiResponse<User>>(`/users/${id}`),

  create: (data: CreateUserDTO) =>
    apiClient.post<ApiResponse<User>>('/users', data),

  update: (id: string, data: UpdateUserDTO) =>
    apiClient.put<ApiResponse<User>>(`/users/${id}`, data),

  delete: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`/users/${id}`),

  resetPassword: (id: string) =>
    apiClient.post<ApiResponse<null>>(`/users/${id}/reset-password`),
};
