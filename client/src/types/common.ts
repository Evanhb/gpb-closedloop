// 枚举 — 值用中文，与后端DB CHECK约束一致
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

// API响应类型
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

// 路由元信息
export interface RouteMeta {
  permission?: UserRole[];
  title?: string;
}
