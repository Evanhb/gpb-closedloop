export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  department_id: string;
  department_name?: string;
  avatar?: string;
  phone?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateUserDTO {
  name: string;
  email: string;
  password: string;
  role: string;
  department_id: string;
  phone?: string;
}

export interface UpdateUserDTO {
  name?: string;
  email?: string;
  role?: string;
  department_id?: string;
  phone?: string;
  is_active?: boolean;
}

export interface UserFilter {
  page?: number;
  pageSize?: number;
  role?: string;
  department_id?: string;
  is_active?: boolean;
  keyword?: string;
}

export interface Department {
  id: string;
  name: string;
  parent_id: string | null;
  manager_id: string | null;
  manager_name?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateDepartmentDTO {
  name: string;
  parent_id?: string;
  manager_id?: string;
  description?: string;
}

export interface UpdateDepartmentDTO {
  name?: string;
  parent_id?: string | null;
  manager_id?: string;
  description?: string;
}

export interface OperationLog {
  id: string;
  user_id: string;
  user_name: string;
  action: string;
  module: string;
  target_type: string;
  target_id: string;
  detail: string;
  ip_address: string;
  created_at: string;
}

export interface OperationLogFilter {
  page?: number;
  pageSize?: number;
  user_id?: string;
  module?: string;
  action?: string;
  start_date?: string;
  end_date?: string;
}

export interface Alert {
  id: string;
  type: string;
  title: string;
  message: string;
  status: string;
  target_type: string;
  target_id: string;
  target_name: string;
  triggered_at: string;
  read_at: string | null;
  user_id: string;
}

export interface AlertFilter {
  page?: number;
  pageSize?: number;
  type?: string;
  status?: string;
  user_id?: string;
}

export interface AIReport {
  id: string;
  report_type: string;
  title: string;
  content: string;
  period_start: string;
  period_end: string;
  generated_at: string;
  goal_id?: string;
  department_id?: string;
}

export interface GenerateReportDTO {
  report_type: string;
  period_start: string;
  period_end: string;
  goal_id?: string;
  department_id?: string;
}
