import { create } from 'zustand';
import { planApi } from '../api/plans';
import type { Plan, CreatePlanDTO, UpdatePlanDTO, PlanFilter } from '../types';

interface PlanState {
  items: Plan[];
  current: Plan | null;
  loading: boolean;
  error: string | null;
  total: number;
  page: number;
  pageSize: number;
  fetchItems: (filter?: PlanFilter) => Promise<void>;
  fetchById: (id: string) => Promise<void>;
  create: (data: CreatePlanDTO) => Promise<void>;
  update: (id: string, data: UpdatePlanDTO) => Promise<void>;
  terminate: (id: string) => Promise<void>;
  clearCurrent: () => void;
  clearError: () => void;
}

export const usePlanStore = create<PlanState>((set) => ({
  items: [],
  current: null,
  loading: false,
  error: null,
  total: 0,
  page: 1,
  pageSize: 10,

  fetchItems: async (filter?: PlanFilter) => {
    set({ loading: true, error: null });
    try {
      const response = await planApi.list(filter);
      const { items, total, page, pageSize } = response.data.data;
      set({ items, total, page, pageSize, loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '获取计划列表失败';
      set({ loading: false, error: message });
    }
  },

  fetchById: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const response = await planApi.getById(id);
      set({ current: response.data.data, loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '获取计划详情失败';
      set({ loading: false, error: message });
    }
  },

  create: async (data: CreatePlanDTO) => {
    set({ loading: true, error: null });
    try {
      await planApi.create(data);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '创建计划失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  update: async (id: string, data: UpdatePlanDTO) => {
    set({ loading: true, error: null });
    try {
      await planApi.update(id, data);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '更新计划失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  terminate: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await planApi.terminate(id);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '终止计划失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  clearCurrent: () => set({ current: null }),
  clearError: () => set({ error: null }),
}));
