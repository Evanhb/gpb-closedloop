import { create } from 'zustand';
import { budgetApi } from '../api/budgets';
import { consumptionApi } from '../api/consumptions';
import type {
  Budget,
  BudgetConsumption,
  CreateBudgetDTO,
  UpdateBudgetDTO,
  BudgetFilter,
  CreateConsumptionDTO,
  ConsumptionFilter,
} from '../types';

interface BudgetState {
  items: Budget[];
  current: Budget | null;
  consumptions: BudgetConsumption[];
  loading: boolean;
  error: string | null;
  total: number;
  page: number;
  pageSize: number;
  consumptionTotal: number;
  consumptionPage: number;
  consumptionPageSize: number;
  fetchItems: (filter?: BudgetFilter) => Promise<void>;
  fetchById: (id: string) => Promise<void>;
  create: (data: CreateBudgetDTO) => Promise<void>;
  update: (id: string, data: UpdateBudgetDTO) => Promise<void>;
  freeze: (id: string) => Promise<void>;
  unfreeze: (id: string) => Promise<void>;
  fetchConsumptions: (filter?: ConsumptionFilter) => Promise<void>;
  addConsumption: (data: CreateConsumptionDTO) => Promise<void>;
  clearCurrent: () => void;
  clearError: () => void;
}

export const useBudgetStore = create<BudgetState>((set) => ({
  items: [],
  current: null,
  consumptions: [],
  loading: false,
  error: null,
  total: 0,
  page: 1,
  pageSize: 10,
  consumptionTotal: 0,
  consumptionPage: 1,
  consumptionPageSize: 10,

  fetchItems: async (filter?: BudgetFilter) => {
    set({ loading: true, error: null });
    try {
      const response = await budgetApi.list(filter);
      const { items, total, page, pageSize } = response.data.data;
      set({ items, total, page, pageSize, loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '获取预算列表失败';
      set({ loading: false, error: message });
    }
  },

  fetchById: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const response = await budgetApi.getById(id);
      set({ current: response.data.data, loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '获取预算详情失败';
      set({ loading: false, error: message });
    }
  },

  create: async (data: CreateBudgetDTO) => {
    set({ loading: true, error: null });
    try {
      await budgetApi.create(data);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '创建预算失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  update: async (id: string, data: UpdateBudgetDTO) => {
    set({ loading: true, error: null });
    try {
      await budgetApi.update(id, data);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '更新预算失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  freeze: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await budgetApi.freeze(id);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '冻结预算失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  unfreeze: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await budgetApi.unfreeze(id);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '解冻预算失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  fetchConsumptions: async (filter?: ConsumptionFilter) => {
    set({ loading: true, error: null });
    try {
      const response = await consumptionApi.list(filter);
      const { items, total, page, pageSize } = response.data.data;
      set({
        consumptions: items,
        consumptionTotal: total,
        consumptionPage: page,
        consumptionPageSize: pageSize,
        loading: false,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '获取消耗记录失败';
      set({ loading: false, error: message });
    }
  },

  addConsumption: async (data: CreateConsumptionDTO) => {
    set({ loading: true, error: null });
    try {
      await consumptionApi.create(data);
      set({ loading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '添加消耗记录失败';
      set({ loading: false, error: message });
      throw err;
    }
  },

  clearCurrent: () => set({ current: null }),
  clearError: () => set({ error: null }),
}));
