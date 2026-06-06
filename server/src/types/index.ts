// ============================================================
// GPB 经营闭环系统 — 后端 TypeScript 类型定义
// ============================================================

// ---- 枚举（值用中文，与数据库 CHECK 约束一致） ----

export enum GoalPeriod {
  MONTHLY = '月度',
  QUARTERLY = '季度',
  YEARLY = '年度',
}

export enum GoalStatus {
  NOT_STARTED = '未开始',
  IN_PROGRESS = '进行中',
  COMPLETED = '已完成',
  NOT_MET = '未达标',
  VOIDED = '已作废',
}

export enum GoalType {
  COMPANY = '公司级',
  DEPARTMENT = '部门级',
  PERSONAL = '个人',
}

export enum PlanStatus {
  NOT_STARTED = '未开始',
  IN_PROGRESS = '进行中',
  OVERDUE_WARNING = '延期预警',
  OVERDUE = '已逾期',
  COMPLETED = '已完成',
  TERMINATED = '已终止',
}

export enum PlanPriority {
  HIGH = '高',
  MEDIUM = '中',
  LOW = '低',
}

export enum PlanLevel {
  MONTHLY = '月度',
  WEEKLY = '周度',
  DAILY = '日度',
}

export enum PlanCreateType {
  AI_DECOMPOSE = 'AI拆解',
  LEADER_ASSIGN = '领导下发',
  SELF_CREATE = '自建',
}

export enum BudgetType {
  EXPENSE = '费用',
  MATERIAL = '物料',
  LABOR = '工时',
  OUTSOURCE = '外协',
}

export enum BudgetStatus {
  NOT_ACTIVE = '未启用',
  NORMAL = '正常',
  NEAR_OVER = '即将超支',
  OVERSPENT = '已超支',
  FROZEN = '已冻结',
}

export enum ConsumptionType {
  REIMBURSE = '报销',
  PICK_MATERIAL = '领料',
  LABOR_INPUT = '工时录入',
}

export enum UserRole {
  SUPER_ADMIN = '超级管理员',
  DEPT_MANAGER = '部门负责人',
  EMPLOYEE = '普通员工',
  FINANCE = '财务岗',
}

export enum AlertType {
  PLAN_OVERDUE = '计划延期',
  BUDGET_OVERSPENT = '预算超支',
  GOAL_LAG = '目标滞后',
}

export enum AlertStatus {
  UNREAD = '未读',
  READ = '已读',
}

export enum AIReportType {
  DAILY = '日报',
  WEEKLY = '周报',
  MONTHLY = '月报',
  REVIEW = '复盘',
}

// ---- 数据库行类型（与表一一对应） ----

export interface GoalRow {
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
}

export interface PlanRow {
  id: string;
  goal_id: string;
  budget_id: string | null;
  name: string;
  owner_id: string;
  assistant_ids: string;
  start_time: string;
  end_time: string;
  priority: string;
  description: string | null;
  progress: number;
  current_issue: string | null;
  deliverable: string | null;
  create_type: string;
  plan_level: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface BudgetRow {
  id: string;
  name: string;
  department_id: string;
  goal_id: string;
  budget_type: string;
  total_amount: number;
  used_amount: number;
  remaining_amount: number;
  status: string;
  period: string;
  created_at: string;
  updated_at: string;
}

export interface BudgetConsumptionRow {
  id: string;
  budget_id: string;
  plan_id: string;
  amount: number;
  type: string;
  description: string | null;
  operator_id: string;
  created_at: string;
}

export interface DepartmentRow {
  id: string;
  name: string;
  parent_id: string | null;
  manager_id: string | null;
  labor_rate: number;
  created_at: string;
  updated_at: string;
}

export interface UserRow {
  id: string;
  name: string;
  department_id: string;
  role: string;
  email: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

export interface OperationLogRow {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  old_value: string | null;
  new_value: string | null;
  operator_id: string;
  created_at: string;
}

export interface AlertRow {
  id: string;
  type: string;
  entity_type: string;
  entity_id: string;
  message: string;
  status: string;
  target_user_id: string;
  created_at: string;
}

export interface AIReportRow {
  id: string;
  type: string;
  content: string;
  goal_id: string | null;
  period_start: string;
  period_end: string;
  created_at: string;
}

// ---- DTO 类型 ----

export interface CreateGoalDTO {
  name: string;
  department_id: string;
  owner_id: string;
  period: string;
  metric: string;
  weight?: number;
  goal_type: string;
  parent_goal_id?: string | null;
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

export interface CreatePlanDTO {
  goal_id: string;
  budget_id?: string | null;
  name: string;
  owner_id: string;
  assistant_ids?: string[];
  start_time: string;
  end_time: string;
  priority?: string;
  description?: string | null;
  create_type?: string;
  plan_level: string;
}

export interface UpdatePlanDTO {
  name?: string;
  budget_id?: string | null;
  owner_id?: string;
  assistant_ids?: string[];
  start_time?: string;
  end_time?: string;
  priority?: string;
  description?: string | null;
  plan_level?: string;
  current_issue?: string | null;
  deliverable?: string | null;
}

export interface CreateBudgetDTO {
  name: string;
  department_id: string;
  goal_id: string;
  budget_type: string;
  total_amount: number;
  period: string;
}

export interface UpdateBudgetDTO {
  name?: string;
  total_amount?: number;
  period?: string;
}

export interface CreateConsumptionDTO {
  budget_id: string;
  plan_id: string;
  amount: number;
  type: string;
  description?: string | null;
}

// ---- API 响应类型 ----

export interface ApiResponse<T> {
  code: number;
  data: T;
  message: string;
}

export interface PaginatedData<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PaginatedResponse<T> {
  code: number;
  data: PaginatedData<T>;
  message: string;
}

// ---- JWT Payload ----

export interface JwtPayload {
  userId: string;
  role: string;
}

// ---- 扩展 Express Request ----

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
