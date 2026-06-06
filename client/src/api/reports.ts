import apiClient from './client';
import type { OperationLog, OperationLogFilter, PaginatedData, AIReport, GenerateReportDTO, ApiResponse } from '../types';

export const reportApi = {
  // 操作日志
  getOperationLogs: (filter?: OperationLogFilter) =>
    apiClient.get<ApiResponse<PaginatedData<OperationLog>>>('/reports/operation-logs', { params: filter }),

  // AI报表
  generateReport: (data: GenerateReportDTO) =>
    apiClient.post<ApiResponse<AIReport>>('/reports/generate', data),

  getReports: (params?: { report_type?: string; page?: number; pageSize?: number }) =>
    apiClient.get<ApiResponse<PaginatedData<AIReport>>>('/reports', { params }),

  getReportById: (id: string) =>
    apiClient.get<ApiResponse<AIReport>>(`/reports/${id}`),

  // 三位一体报表
  getTrinityReport: (params: { goal_id: string }) =>
    apiClient.get<ApiResponse<Record<string, unknown>>>('/reports/trinity', { params }),
};
