import { create } from 'zustand';
import { goalApi } from '../api/goals';
import type { Goal, CreateGoalDTO, UpdateGoalDTO, GoalFilter } from '../types';

interface GoalState {
  items: Goal[];
  current: Goal | null;
  loading: boolean;
  error: string | null;
  total: number;
  page: number;
  pageSize: number;
  fetchItems: (filter?: GoalFilter) => Promise<void>;
  fetchById: (id: string) => Promise<void>;
  create: (data: CreateGoalDTO) => Promise<void>;
  update: (id: string, data: UpdateGoalDTO) => Promise<void>;
  voidGoal: (id: string) => Promise<void>;
  review: (id: string) => Promise<void>;
  clearCurrent: () => void;
  clearError: () => void;
}

export const useGoalStore = create<GoalState>((set) => ({
  items: [],
  current: null,
  loading: false,
  error: null,
  total: 0,
  page: 1,
  pageSize: 10,

  fetchItems: async (filter?: GoalFilter) => {
    set({ loading: true, error: null });
    try {
      const response = await goalApi.list(filter);
      const { items, total, page, pageSize } = response.data.data;
      set({ items, total, page, pageSize, loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '获取目标列表失败';
      set({ loading: false, error: message });
    }
  },

  fetchById: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const response = await goalApi.getById(id);
      set({ current: response.data.data, loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '获取目标详情失败';
      set({ loading: false, error: message });
    }
  },

  create: async (data: CreateGoalDTO) => {
    set({ loading: true, error: null });
    try {
      await goalApi.create(data);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '创建目标失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  update: async (id: string, data: UpdateGoalDTO) => {
    set({ loading: true, error: null });
    try {
      await goalApi.update(id, data);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '更新目标失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  voidGoal: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await goalApi.voidGoal(id);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '作废目标失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  review: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await goalApi.review(id);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '审核目标失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  clearCurrent: () => set({ current: null }),
  clearError: () => set({ error: null }),
}));
