import apiClient from './client';
import type { BudgetConsumption, CreateConsumptionDTO, ConsumptionFilter, PaginatedData, ApiResponse } from '../types';

export const consumptionApi = {
  list: (filter?: ConsumptionFilter) =>
    apiClient.get<ApiResponse<PaginatedData<BudgetConsumption>>>('/consumptions', { params: filter }),

  create: (data: CreateConsumptionDTO) =>
    apiClient.post<ApiResponse<BudgetConsumption>>('/consumptions', data),

  getById: (id: string) =>
    apiClient.get<ApiResponse<BudgetConsumption>>(`/consumptions/${id}`),
};
