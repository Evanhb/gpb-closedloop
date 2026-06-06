import apiClient from './client';
import type { Goal, CreateGoalDTO, UpdateGoalDTO, GoalFilter, PaginatedData, ApiResponse } from '../types';

export const goalApi = {
  list: (filter?: GoalFilter) =>
    apiClient.get<ApiResponse<PaginatedData<Goal>>>('/goals', { params: filter }),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Goal>>(`/goals/${id}`),

  create: (data: CreateGoalDTO) =>
    apiClient.post<ApiResponse<Goal>>('/goals', data),

  update: (id: string, data: UpdateGoalDTO) =>
    apiClient.put<ApiResponse<Goal>>(`/goals/${id}`, data),

  voidGoal: (id: string) =>
    apiClient.patch<ApiResponse<Goal>>(`/goals/${id}/void`),

  review: (id: string) =>
    apiClient.post<ApiResponse<null>>(`/goals/${id}/review`),
};
