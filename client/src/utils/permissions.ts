import { UserRole } from '../types/common';

/** 超级管理员 + 部门负责人可创建目标 */
export function canCreateGoal(role: string): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.DEPT_MANAGER;
}

/** 超级管理员 + 部门负责人可编辑目标 */
export function canEditGoal(role: string): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.DEPT_MANAGER;
}

/** 仅超级管理员可作废目标 */
export function canVoidGoal(role: string): boolean {
  return role === UserRole.SUPER_ADMIN;
}

/** 超级管理员 + 部门负责人可创建计划 */
export function canCreatePlan(role: string): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.DEPT_MANAGER;
}

/** 超级管理员 + 部门负责人可创建预算 */
export function canCreateBudget(role: string): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.DEPT_MANAGER;
}

/** 超级管理员 + 财务岗可冻结预算 */
export function canFreezeBudget(role: string): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.FINANCE;
}

/** 超级管理员可查看所有数据 */
export function canViewAll(role: string): boolean {
  return role === UserRole.SUPER_ADMIN;
}

/** 超级管理员可管理系统 */
export function canManageSystem(role: string): boolean {
  return role === UserRole.SUPER_ADMIN;
}

/** 超级管理员 + 部门负责人可审核 */
export function canReview(role: string): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.DEPT_MANAGER;
}

/** 财务岗可查看报表 */
export function canViewFinanceReport(role: string): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.FINANCE;
}
