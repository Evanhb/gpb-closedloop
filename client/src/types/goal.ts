export interface Goal {
  id: string;
  name: string;
  department_id: string;
  owner_id: string;
  period: string;
  metric: string;
  weight: number;
  progress: number;
  status: string;
  goal_type: string;
  parent_goal_id: string | null;
  created_at: string;
  updated_at: string;
  // 关联数据（详情页使用）
  plans?: PlanSummary[];
  budgets?: BudgetSummary[];
}

export interface PlanSummary {
  id: string;
  name: string;
  status: string;
}

export interface BudgetSummary {
  id: string;
  name: string;
  budget_type: string;
  amount: number;
}

export interface CreateGoalDTO {
  name: string;
  department_id: string;
  owner_id: string;
  period: string;
  metric: string;
  weight: number;
  goal_type: string;
  parent_goal_id?: string;
}

export interface UpdateGoalDTO {
  name?: string;
  department_id?: string;
  owner_id?: string;
  period?: string;
  metric?: string;
  weight?: number;
  goal_type?: string;
  parent_goal_id?: string | null;
}

export interface GoalFilter {
  page?: number;
  pageSize?: number;
  status?: string;
  goal_type?: string;
  department_id?: string;
  period?: string;
}
