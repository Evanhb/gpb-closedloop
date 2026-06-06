import { create } from 'zustand';
import { alertApi } from '../api/alerts';
import type { Alert, AlertFilter } from '../types';

interface AlertState {
  items: Alert[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  total: number;
  page: number;
  pageSize: number;
  fetchItems: (filter?: AlertFilter) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearError: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  items: [],
  unreadCount: 0,
  loading: false,
  error: null,
  total: 0,
  page: 1,
  pageSize: 10,

  fetchItems: async (filter?: AlertFilter) => {
    set({ loading: true, error: null });
    try {
      const response = await alertApi.list(filter);
      const { items, total, page, pageSize } = response.data.data;
      set({ items, total, page, pageSize, loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '获取预警列表失败';
      set({ loading: false, error: message });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const response = await alertApi.unreadCount();
      set({ unreadCount: response.data.data.count });
    } catch {
      // 静默处理，预警计数非关键
    }
  },

  markAsRead: async (id: string) => {
    try {
      await alertApi.markRead(id);
      set((state) => ({
        items: state.items.map((alert) =>
          alert.id === id ? { ...alert, status: '已读', read_at: new Date().toISOString() } : alert
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '标记已读失败';
      set({ error: message });
    }
  },

  markAllAsRead: async () => {
    try {
      await alertApi.markAllRead();
      set((state) => ({
        items: state.items.map((alert) => ({
          ...alert,
          status: '已读',
          read_at: new Date().toISOString(),
        })),
        unreadCount: 0,
      }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '全部标记已读失败';
      set({ error: message });
    }
  },

  clearError: () => set({ error: null }),
}));
