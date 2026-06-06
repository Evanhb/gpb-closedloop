export interface Budget {
  id: string;
  name: string;
  goal_id: string;
  department_id: string;
  budget_type: string;
  total_amount: number;
  used_amount: number;
  remaining_amount: number;
  usage_rate: number;
  status: string;
  start_date: string;
  end_date: string;
  frozen_at: string | null;
  created_at: string;
  updated_at: string;
  consumptions?: BudgetConsumption[];
}

export interface BudgetConsumption {
  id: string;
  budget_id: string;
  consumption_type: string;
  amount: number;
  description: string;
  operator_id: string;
  operator_name: string;
  consumed_at: string;
  created_at: string;
}

export interface CreateBudgetDTO {
  name: string;
  goal_id: string;
  department_id: string;
  budget_type: string;
  total_amount: number;
  start_date: string;
  end_date: string;
}

export interface UpdateBudgetDTO {
  name?: string;
  total_amount?: number;
  start_date?: string;
  end_date?: string;
}

export interface BudgetFilter {
  page?: number;
  pageSize?: number;
  status?: string;
  budget_type?: string;
  department_id?: string;
  goal_id?: string;
}

export interface CreateConsumptionDTO {
  budget_id: string;
  consumption_type: string;
  amount: number;
  description: string;
}

export interface ConsumptionFilter {
  page?: number;
  pageSize?: number;
  budget_id?: string;
  consumption_type?: string;
  operator_id?: string;
}
