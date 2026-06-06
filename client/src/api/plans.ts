import apiClient from './client';
import type { Plan, CreatePlanDTO, UpdatePlanDTO, PlanFilter, PaginatedData, ApiResponse } from '../types';

export const planApi = {
  list: (filter?: PlanFilter) =>
    apiClient.get<ApiResponse<PaginatedData<Plan>>>('/plans', { params: filter }),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Plan>>(`/plans/${id}`),

  create: (data: CreatePlanDTO) =>
    apiClient.post<ApiResponse<Plan>>('/plans', data),

  update: (id: string, data: UpdatePlanDTO) =>
    apiClient.put<ApiResponse<Plan>>(`/plans/${id}`, data),

  terminate: (id: string) =>
    apiClient.patch<ApiResponse<Plan>>(`/plans/${id}/terminate`),

  aiDecompose: (goalId: string) =>
    apiClient.post<ApiResponse<Plan[]>>('/plans/ai-decompose', { goal_id: goalId }),
};
