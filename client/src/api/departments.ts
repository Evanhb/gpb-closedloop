import apiClient from './client';
import type { Department, CreateDepartmentDTO, UpdateDepartmentDTO, PaginatedData, ApiResponse } from '../types';

export const departmentApi = {
  list: (params?: { page?: number; pageSize?: number }) =>
    apiClient.get<ApiResponse<PaginatedData<Department>>>('/departments', { params }),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Department>>(`/departments/${id}`),

  listAll: () =>
    apiClient.get<ApiResponse<Department[]>>('/departments/all'),

  create: (data: CreateDepartmentDTO) =>
    apiClient.post<ApiResponse<Department>>('/departments', data),

  update: (id: string, data: UpdateDepartmentDTO) =>
    apiClient.put<ApiResponse<Department>>(`/departments/${id}`, data),

  delete: (id: string) =>
    apiClient.delete<ApiResponse<null>>(`/departments/${id}`),
};
