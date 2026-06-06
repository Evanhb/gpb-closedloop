// ============================================================
// 报表生成
// ============================================================

import { db } from '../db';
import { GoalRow, PlanRow, BudgetRow, BudgetConsumptionRow } from '../types';

/**
 * 获取目标概览报表
 */
export function getGoalOverview(filters: { department_id?: string; period?: string } = {}): {
  total: number;
  by_status: Record<string, number>;
  avg_progress: number;
} {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.department_id) {
    conditions.push('department_id = ?');
    params.push(filters.department_id);
  }
  if (filters.period) {
    conditions.push('period = ?');
    params.push(filters.period);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const goals: GoalRow[] = db.prepare(`SELECT * FROM goals ${whereClause}`).all(...params) as GoalRow[];

  const byStatus: Record<string, number> = {};
  let totalProgress: number = 0;

  for (const goal of goals) {
    byStatus[goal.status] = (byStatus[goal.status] || 0) + 1;
    totalProgress += goal.progress;
  }

  return {
    total: goals.length,
    by_status: byStatus,
    avg_progress: goals.length > 0 ? Math.round(totalProgress / goals.length) : 0,
  };
}

/**
 * 获取计划执行报表
 */
export function getPlanExecution(filters: { department_id?: string; status?: string } = {}): {
  total: number;
  by_status: Record<string, number>;
  avg_progress: number;
  overdue_count: number;
} {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.department_id) {
    conditions.push('owner_id IN (SELECT id FROM users WHERE department_id = ?)');
    params.push(filters.department_id);
  }
  if (filters.status) {
    conditions.push('status = ?');
    params.push(filters.status);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const plans: PlanRow[] = db.prepare(`SELECT * FROM plans ${whereClause}`).all(...params) as PlanRow[];

  const byStatus: Record<string, number> = {};
  let totalProgress: number = 0;
  let overdueCount: number = 0;

  for (const plan of plans) {
    byStatus[plan.status] = (byStatus[plan.status] || 0) + 1;
    totalProgress += plan.progress;
    if (plan.status === '已逾期') overdueCount++;
  }

  return {
    total: plans.length,
    by_status: byStatus,
    avg_progress: plans.length > 0 ? Math.round(totalProgress / plans.length) : 0,
    overdue_count: overdueCount,
  };
}

/**
 * 获取预算使用报表
 */
export function getBudgetUsage(filters: { department_id?: string; budget_type?: string } = {}): {
  total: number;
  total_amount: number;
  total_used: number;
  total_remaining: number;
  by_status: Record<string, number>;
  overspent_list: BudgetRow[];
} {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.department_id) {
    conditions.push('department_id = ?');
    params.push(filters.department_id);
  }
  if (filters.budget_type) {
    conditions.push('budget_type = ?');
    params.push(filters.budget_type);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const budgets: BudgetRow[] = db.prepare(`SELECT * FROM budgets ${whereClause}`).all(...params) as BudgetRow[];

  const byStatus: Record<string, number> = {};
  let totalAmount: number = 0;
  let totalUsed: number = 0;
  let totalRemaining: number = 0;
  const overspentList: BudgetRow[] = [];

  for (const budget of budgets) {
    byStatus[budget.status] = (byStatus[budget.status] || 0) + 1;
    totalAmount += budget.total_amount;
    totalUsed += budget.used_amount;
    totalRemaining += budget.remaining_amount;
    if (budget.status === '已超支') overspentList.push(budget);
  }

  return {
    total: budgets.length,
    total_amount: totalAmount,
    total_used: totalUsed,
    total_remaining: totalRemaining,
    by_status: byStatus,
    overspent_list: overspentList,
  };
}

/**
 * 获取消耗明细报表
 */
export function getConsumptionDetails(filters: { budget_id?: string; plan_id?: string; start_date?: string; end_date?: string } = {}): {
  items: BudgetConsumptionRow[];
  total_amount: number;
  count: number;
} {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.budget_id) {
    conditions.push('budget_id = ?');
    params.push(filters.budget_id);
  }
  if (filters.plan_id) {
    conditions.push('plan_id = ?');
    params.push(filters.plan_id);
  }
  if (filters.start_date) {
    conditions.push('created_at >= ?');
    params.push(filters.start_date);
  }
  if (filters.end_date) {
    conditions.push('created_at <= ?');
    params.push(filters.end_date);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const items: BudgetConsumptionRow[] = db.prepare(
    `SELECT * FROM budget_consumptions ${whereClause} ORDER BY created_at DESC`
  ).all(...params) as BudgetConsumptionRow[];

  let totalAmount: number = 0;
  for (const item of items) {
    totalAmount += item.amount;
  }

  return { items, total_amount: totalAmount, count: items.length };
}
