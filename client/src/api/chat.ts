import apiClient from './client';
import type { ApiResponse } from '../types/common';

export interface ChatMessage {
  type: 'user' | 'ai';
  text: string;
  timestamp: string;
  data?: unknown;
}

interface ChatResponseData {
  type: 'success' | 'error' | 'info' | 'suggestions';
  message: string;
  data: unknown;
}

export const chatApi = {
  send: (text: string) =>
    apiClient.post<ApiResponse<ChatResponseData>>('/chat/message', { text }),

  greeting: () =>
    apiClient.post<ApiResponse<ChatResponseData>>('/chat/greeting'),
};
