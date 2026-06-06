export interface Plan {
  id: string;
  name: string;
  description: string;
  goal_id: string;
  owner_id: string;
  assistant_ids: string[];
  department_id: string;
  plan_level: string;
  priority: string;
  status: string;
  create_type: string;
  start_date: string;
  end_date: string;
  completion_rate: number;
  parent_plan_id: string | null;
  ai_generated: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreatePlanDTO {
  name: string;
  description: string;
  goal_id: string;
  owner_id: string;
  assistant_ids: string[];
  department_id: string;
  plan_level: string;
  priority: string;
  create_type: string;
  start_date: string;
  end_date: string;
  parent_plan_id?: string;
}

export interface UpdatePlanDTO {
  name?: string;
  description?: string;
  goal_id?: string;
  owner_id?: string;
  assistant_ids?: string[];
  department_id?: string;
  plan_level?: string;
  priority?: string;
  start_date?: string;
  end_date?: string;
  completion_rate?: number;
  parent_plan_id?: string | null;
}

export interface PlanFilter {
  page?: number;
  pageSize?: number;
  status?: string;
  plan_level?: string;
  priority?: string;
  department_id?: string;
  goal_id?: string;
  owner_id?: string;
  create_type?: string;
}
