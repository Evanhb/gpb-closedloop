import apiClient from './client';
import type { ApiResponse } from '../types';

export const aiApi = {
  // AI拆解目标为计划
  decomposeGoal: (goalId: string) =>
    apiClient.post<ApiResponse<Record<string, unknown>[]>>('/ai/decompose', { goal_id: goalId }),

  // AI生成日报
  generateDailyReport: (params: { department_id?: string; date?: string }) =>
    apiClient.post<ApiResponse<Record<string, unknown>>>('/ai/daily-report', params),

  // AI生成周报
  generateWeeklyReport: (params: { department_id?: string; week_start?: string }) =>
    apiClient.post<ApiResponse<Record<string, unknown>>>('/ai/weekly-report', params),

  // AI生成月报
  generateMonthlyReport: (params: { department_id?: string; month?: string }) =>
    apiClient.post<ApiResponse<Record<string, unknown>>>('/ai/monthly-report', params),

  // AI复盘分析
  generateReview: (params: { goal_id: string }) =>
    apiClient.post<ApiResponse<Record<string, unknown>>>('/ai/review', params),

  // AI三位一体分析
  trinityAnalysis: (params: { goal_id: string }) =>
    apiClient.post<ApiResponse<Record<string, unknown>>>('/ai/trinity-analysis', params),

  // AI智能建议
  getSuggestions: (params: { module: string; target_id: string }) =>
    apiClient.post<ApiResponse<Record<string, unknown>[]>>('/ai/suggestions', params),
};
