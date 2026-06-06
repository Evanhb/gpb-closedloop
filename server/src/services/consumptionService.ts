// ============================================================
// 消耗记录 + 自动扣减（事务性最强）
// ============================================================

import { db } from '../db';
import { generateId, formatDate } from '../utils/helpers';
import { brError, BusinessError } from '../utils/errors';
import {
  CreateConsumptionDTO,
  BudgetConsumptionRow,
  BudgetRow,
  BudgetStatus,
  AlertType,
} from '../types';
import * as alertService from './alertService';

/**
 * 创建消耗记录 — BR-04 原子性 / BR-05 余额不足禁止消耗
 * BR-13 余额<20%→即将超支 / BR-14 余额≤0→已超支
 */
export function createConsumption(dto: CreateConsumptionDTO, operatorId: string): BudgetConsumptionRow {
  // 查询预算
  const budget: BudgetRow = db.prepare('SELECT * FROM budgets WHERE id = ?').get(dto.budget_id) as BudgetRow;
  if (!budget) {
    throw new BusinessError(404, 40403, '预算不存在');
  }

  // 查询计划存在性
  const plan = db.prepare('SELECT id, name, owner_id FROM plans WHERE id = ?').get(dto.plan_id) as { id: string; name: string; owner_id: string } | undefined;
  if (!plan) {
    throw new BusinessError(404, 40402, '计划不存在');
  }

  // BR-05: 余额不足禁止消耗
  if (budget.remaining_amount < dto.amount) {
    throw brError('BR04');
  }

  // BR-04: 事务内完成扣减
  const id: string = generateId();
  const now: string = formatDate();

  const transaction = db.transaction(() => {
    // 1. INSERT INTO budget_consumptions
    db.prepare(
      `INSERT INTO budget_consumptions (id, budget_id, plan_id, amount, type, description, operator_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, dto.budget_id, dto.plan_id, dto.amount, dto.type, dto.description ?? null, operatorId, now);

    // 2. UPDATE budgets SET used_amount += amount, remaining_amount -= amount
    db.prepare(
      `UPDATE budgets SET used_amount = used_amount + ?, remaining_amount = remaining_amount - ?, updated_at = ? WHERE id = ?`
    ).run(dto.amount, dto.amount, now, dto.budget_id);

    // 3. 重新获取更新后的预算数据
    const updatedBudget: BudgetRow = db.prepare('SELECT * FROM budgets WHERE id = ?').get(dto.budget_id) as BudgetRow;

    // 4. BR-13 & BR-14: 根据余额更新状态
    let newStatus: string | null = null;
    if (updatedBudget.remaining_amount <= 0) {
      newStatus = BudgetStatus.OVERSPENT;
    } else if (updatedBudget.remaining_amount < updatedBudget.total_amount * 0.2) {
      newStatus = BudgetStatus.NEAR_OVER;
    }

    if (newStatus && newStatus !== updatedBudget.status) {
      db.prepare('UPDATE budgets SET status = ?, updated_at = ? WHERE id = ?').run(newStatus, now, dto.budget_id);
    }
  });

  transaction();

  // 5. BR-10: 超支/即将超支 → 发送预警
  const finalBudget: BudgetRow = db.prepare('SELECT * FROM budgets WHERE id = ?').get(dto.budget_id) as BudgetRow;
  if (finalBudget.status === BudgetStatus.OVERSPENT) {
    alertService.sendAlert(
      AlertType.BUDGET_OVERSPENT,
      'budget',
      dto.budget_id,
      `预算「${budget.name}」已超支，剩余金额 ${finalBudget.remaining_amount}`,
      plan.owner_id
    );
  } else if (finalBudget.status === BudgetStatus.NEAR_OVER) {
    alertService.sendAlert(
      AlertType.BUDGET_OVERSPENT,
      'budget',
      dto.budget_id,
      `预算「${budget.name}」即将超支，剩余金额 ${finalBudget.remaining_amount}`,
      plan.owner_id
    );
  }

  return db.prepare('SELECT * FROM budget_consumptions WHERE id = ?').get(id) as BudgetConsumptionRow;
}

/**
 * 分页查询消耗记录列表
 */
export function getConsumptions(
  page: number = 1,
  pageSize: number = 20,
  filters: { budget_id?: string; plan_id?: string } = {}
): { items: BudgetConsumptionRow[]; total: number; page: number; pageSize: number } {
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

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total: number = (
    db.prepare(`SELECT COUNT(*) as count FROM budget_consumptions ${whereClause}`).get(...params) as { count: number }
  ).count;

  const offset: number = (page - 1) * pageSize;
  const items: BudgetConsumptionRow[] = db.prepare(
    `SELECT * FROM budget_consumptions ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, pageSize, offset) as BudgetConsumptionRow[];

  return { items, total, page, pageSize };
}

/**
 * 按预算查询消耗记录
 */
export function getConsumptionsByBudget(
  budgetId: string,
  page: number = 1,
  pageSize: number = 20
): { items: BudgetConsumptionRow[]; total: number; page: number; pageSize: number } {
  return getConsumptions(page, pageSize, { budget_id: budgetId });
}
