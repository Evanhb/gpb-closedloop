import apiClient from './client';
import type { ApiResponse } from '../types';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    department_id: string;
    department_name?: string;
  };
}

export const authApi = {
  login: (data: LoginRequest) =>
    apiClient.post<ApiResponse<LoginResponse>>('/auth/login', data),

  me: () =>
    apiClient.get<ApiResponse<{ id: string; name: string; email: string; role: string; department_id: string; department_name?: string; is_active: boolean }>>('/auth/me'),

  changePassword: (data: { oldPassword: string; newPassword: string }) =>
    apiClient.post<ApiResponse<null>>('/auth/change-password', data),
};
