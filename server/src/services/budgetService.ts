// ============================================================
// 预算业务逻辑 + 余额管理
// ============================================================

import { db } from '../db';
import { generateId, formatDate } from '../utils/helpers';
import { BusinessError, brError } from '../utils/errors';
import {
  CreateBudgetDTO,
  UpdateBudgetDTO,
  BudgetRow,
  BudgetConsumptionRow,
  PlanRow,
  BudgetStatus,
} from '../types';

/**
 * 创建预算 — BR-03: 预算必须挂接目标
 */
export function createBudget(dto: CreateBudgetDTO): BudgetRow {
  // BR-03: goal_id 必填
  if (!dto.goal_id) {
    throw brError('BR03');
  }

  // 校验目标存在
  const goal = db.prepare('SELECT id FROM goals WHERE id = ?').get(dto.goal_id);
  if (!goal) {
    throw brError('BR03');
  }

  // BR-15: 校验 department_id 存在
  const dept = db.prepare('SELECT id FROM departments WHERE id = ?').get(dto.department_id);
  if (!dept) {
    throw brError('BR15');
  }

  const id: string = generateId();
  const now: string = formatDate();

  db.prepare(
    `INSERT INTO budgets (id, name, department_id, goal_id, budget_type, total_amount, used_amount, remaining_amount, status, period, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    dto.name,
    dto.department_id,
    dto.goal_id,
    dto.budget_type,
    dto.total_amount,
    0,
    dto.total_amount,
    BudgetStatus.NORMAL,
    dto.period,
    now,
    now
  );

  return getBudgetById(id) as BudgetRow;
}

/**
 * 分页查询预算列表
 */
export function getBudgets(
  page: number = 1,
  pageSize: number = 20,
  filters: { status?: string; budget_type?: string; department_id?: string; goal_id?: string } = {}
): { items: BudgetRow[]; total: number; page: number; pageSize: number } {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status) {
    conditions.push('status = ?');
    params.push(filters.status);
  }
  if (filters.budget_type) {
    conditions.push('budget_type = ?');
    params.push(filters.budget_type);
  }
  if (filters.department_id) {
    conditions.push('department_id = ?');
    params.push(filters.department_id);
  }
  if (filters.goal_id) {
    conditions.push('goal_id = ?');
    params.push(filters.goal_id);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total: number = (
    db.prepare(`SELECT COUNT(*) as count FROM budgets ${whereClause}`).get(...params) as { count: number }
  ).count;

  const offset: number = (page - 1) * pageSize;
  const items: BudgetRow[] = db.prepare(
    `SELECT * FROM budgets ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, pageSize, offset) as BudgetRow[];

  return { items, total, page, pageSize };
}

/**
 * 获取预算详情（含 consumptions 和 related_plans）
 */
export function getBudgetById(id: string): BudgetRow & { consumptions: BudgetConsumptionRow[]; related_plans: PlanRow[] } {
  const budget: BudgetRow | undefined = db.prepare('SELECT * FROM budgets WHERE id = ?').get(id) as BudgetRow | undefined;
  if (!budget) {
    throw new BusinessError(404, 40403, '预算不存在');
  }

  const consumptions: BudgetConsumptionRow[] = db.prepare(
    'SELECT * FROM budget_consumptions WHERE budget_id = ?'
  ).all(id) as BudgetConsumptionRow[];

  const relatedPlans: PlanRow[] = db.prepare(
    'SELECT * FROM plans WHERE budget_id = ?'
  ).all(id) as PlanRow[];

  return { ...budget, consumptions, related_plans: relatedPlans };
}

/**
 * 更新预算
 */
export function updateBudget(id: string, dto: UpdateBudgetDTO): BudgetRow {
  const budget: BudgetRow = db.prepare('SELECT * FROM budgets WHERE id = ?').get(id) as BudgetRow;
  if (!budget) {
    throw new BusinessError(404, 40403, '预算不存在');
  }

  const fields: string[] = [];
  const params: unknown[] = [];

  if (dto.name !== undefined) { fields.push('name = ?'); params.push(dto.name); }
  if (dto.total_amount !== undefined) {
    fields.push('total_amount = ?');
    params.push(dto.total_amount);
    // 重新计算 remaining_amount
    const newRemaining: number = dto.total_amount - budget.used_amount;
    fields.push('remaining_amount = ?');
    params.push(newRemaining);
  }
  if (dto.period !== undefined) { fields.push('period = ?'); params.push(dto.period); }

  if (fields.length === 0) {
    return budget;
  }

  fields.push('updated_at = ?');
  params.push(formatDate());
  params.push(id);

  db.prepare(`UPDATE budgets SET ${fields.join(', ')} WHERE id = ?`).run(...params);

  return db.prepare('SELECT * FROM budgets WHERE id = ?').get(id) as BudgetRow;
}

/**
 * 冻结预算
 */
export function freezeBudget(id: string): BudgetRow {
  const budget: BudgetRow = db.prepare('SELECT * FROM budgets WHERE id = ?').get(id) as BudgetRow;
  if (!budget) {
    throw new BusinessError(404, 40403, '预算不存在');
  }

  db.prepare("UPDATE budgets SET status = '已冻结', updated_at = ? WHERE id = ?").run(formatDate(), id);

  return db.prepare('SELECT * FROM budgets WHERE id = ?').get(id) as BudgetRow;
}

/**
 * 解冻预算 — 根据余额重算状态
 */
export function unfreezeBudget(id: string): BudgetRow {
  const budget: BudgetRow = db.prepare('SELECT * FROM budgets WHERE id = ?').get(id) as BudgetRow;
  if (!budget) {
    throw new BusinessError(404, 40403, '预算不存在');
  }

  let newStatus: string;
  if (budget.remaining_amount <= 0) {
    newStatus = BudgetStatus.OVERSPENT;
  } else if (budget.remaining_amount < budget.total_amount * 0.2) {
    newStatus = BudgetStatus.NEAR_OVER;
  } else {
    newStatus = BudgetStatus.NORMAL;
  }

  db.prepare('UPDATE budgets SET status = ?, updated_at = ? WHERE id = ?').run(newStatus, formatDate(), id);

  return db.prepare('SELECT * FROM budgets WHERE id = ?').get(id) as BudgetRow;
}
