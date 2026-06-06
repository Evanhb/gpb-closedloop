import apiClient from './client';
import type { Budget, CreateBudgetDTO, UpdateBudgetDTO, BudgetFilter, PaginatedData, ApiResponse } from '../types';

export const budgetApi = {
  list: (filter?: BudgetFilter) =>
    apiClient.get<ApiResponse<PaginatedData<Budget>>>('/budgets', { params: filter }),

  getById: (id: string) =>
    apiClient.get<ApiResponse<Budget>>(`/budgets/${id}`),

  create: (data: CreateBudgetDTO) =>
    apiClient.post<ApiResponse<Budget>>('/budgets', data),

  update: (id: string, data: UpdateBudgetDTO) =>
    apiClient.put<ApiResponse<Budget>>(`/budgets/${id}`, data),

  freeze: (id: string) =>
    apiClient.patch<ApiResponse<Budget>>(`/budgets/${id}/freeze`),

  unfreeze: (id: string) =>
    apiClient.patch<ApiResponse<Budget>>(`/budgets/${id}/unfreeze`),
};
