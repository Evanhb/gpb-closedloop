// ============================================================
// 计划业务逻辑 + 状态流转
// ============================================================

import { db } from '../db';
import { generateId, formatDate, stringifyAssistantIds } from '../utils/helpers';
import { BusinessError, brError } from '../utils/errors';
import {
  CreatePlanDTO,
  UpdatePlanDTO,
  PlanRow,
  BudgetConsumptionRow,
  PlanStatus,
} from '../types';
import * as goalService from './goalService';

/**
 * 创建计划 — BR-01: 计划必须绑定目标
 */
export function createPlan(dto: CreatePlanDTO): PlanRow {
  // BR-01: goal_id 必填
  if (!dto.goal_id) {
    throw brError('BR01');
  }

  // 校验目标存在
  const goal = db.prepare('SELECT id FROM goals WHERE id = ?').get(dto.goal_id);
  if (!goal) {
    throw brError('BR01');
  }

  // BR-15: 校验 owner_id 存在
  const owner = db.prepare('SELECT id FROM users WHERE id = ?').get(dto.owner_id);
  if (!owner) {
    throw brError('BR15');
  }

  // 如果有 budget_id，校验预算存在
  if (dto.budget_id) {
    const budget = db.prepare('SELECT id FROM budgets WHERE id = ?').get(dto.budget_id);
    if (!budget) {
      throw brError('BR15');
    }
  }

  const id: string = generateId();
  const now: string = formatDate();

  db.prepare(
    `INSERT INTO plans (id, goal_id, budget_id, name, owner_id, assistant_ids, start_time, end_time, priority, description, progress, current_issue, deliverable, create_type, plan_level, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    dto.goal_id,
    dto.budget_id ?? null,
    dto.name,
    dto.owner_id,
    stringifyAssistantIds(dto.assistant_ids || []),
    dto.start_time,
    dto.end_time,
    dto.priority || '中',
    dto.description ?? null,
    0,
    null,
    null,
    dto.create_type || '自建',
    dto.plan_level,
    PlanStatus.NOT_STARTED,
    now,
    now
  );

  return getPlanById(id) as PlanRow;
}

/**
 * 分页查询计划列表
 */
export function getPlans(
  page: number = 1,
  pageSize: number = 20,
  filters: { status?: string; plan_level?: string; owner_id?: string; goal_id?: string } = {}
): { items: PlanRow[]; total: number; page: number; pageSize: number } {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status) {
    conditions.push('status = ?');
    params.push(filters.status);
  }
  if (filters.plan_level) {
    conditions.push('plan_level = ?');
    params.push(filters.plan_level);
  }
  if (filters.owner_id) {
    conditions.push('owner_id = ?');
    params.push(filters.owner_id);
  }
  if (filters.goal_id) {
    conditions.push('goal_id = ?');
    params.push(filters.goal_id);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total: number = (
    db.prepare(`SELECT COUNT(*) as count FROM plans ${whereClause}`).get(...params) as { count: number }
  ).count;

  const offset: number = (page - 1) * pageSize;
  const items: PlanRow[] = db.prepare(
    `SELECT * FROM plans ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, pageSize, offset) as PlanRow[];

  return { items, total, page, pageSize };
}

/**
 * 获取计划详情（含关联 consumptions）
 */
export function getPlanById(id: string): PlanRow & { consumptions: BudgetConsumptionRow[] } {
  const plan: PlanRow | undefined = db.prepare('SELECT * FROM plans WHERE id = ?').get(id) as PlanRow | undefined;
  if (!plan) {
    throw new BusinessError(404, 40402, '计划不存在');
  }

  const consumptions: BudgetConsumptionRow[] = db.prepare(
    'SELECT * FROM budget_consumptions WHERE plan_id = ?'
  ).all(id) as BudgetConsumptionRow[];

  return { ...plan, consumptions };
}

/**
 * 更新计划
 */
export function updatePlan(id: string, dto: UpdatePlanDTO): PlanRow {
  const plan: PlanRow = db.prepare('SELECT * FROM plans WHERE id = ?').get(id) as PlanRow;
  if (!plan) {
    throw new BusinessError(404, 40402, '计划不存在');
  }

  const fields: string[] = [];
  const params: unknown[] = [];

  if (dto.name !== undefined) { fields.push('name = ?'); params.push(dto.name); }
  if (dto.budget_id !== undefined) { fields.push('budget_id = ?'); params.push(dto.budget_id); }
  if (dto.owner_id !== undefined) { fields.push('owner_id = ?'); params.push(dto.owner_id); }
  if (dto.assistant_ids !== undefined) { fields.push('assistant_ids = ?'); params.push(stringifyAssistantIds(dto.assistant_ids)); }
  if (dto.start_time !== undefined) { fields.push('start_time = ?'); params.push(dto.start_time); }
  if (dto.end_time !== undefined) { fields.push('end_time = ?'); params.push(dto.end_time); }
  if (dto.priority !== undefined) { fields.push('priority = ?'); params.push(dto.priority); }
  if (dto.description !== undefined) { fields.push('description = ?'); params.push(dto.description); }
  if (dto.plan_level !== undefined) { fields.push('plan_level = ?'); params.push(dto.plan_level); }
  if (dto.current_issue !== undefined) { fields.push('current_issue = ?'); params.push(dto.current_issue); }
  if (dto.deliverable !== undefined) { fields.push('deliverable = ?'); params.push(dto.deliverable); }

  if (fields.length === 0) {
    return plan;
  }

  fields.push('updated_at = ?');
  params.push(formatDate());
  params.push(id);

  db.prepare(`UPDATE plans SET ${fields.join(', ')} WHERE id = ?`).run(...params);

  return db.prepare('SELECT * FROM plans WHERE id = ?').get(id) as PlanRow;
}

/**
 * 变更计划状态 — BR-02: 执行类计划必须绑定预算; BR-12: 状态流转合法性
 */
export function updatePlanStatus(id: string, newStatus: string): PlanRow {
  const plan: PlanRow = db.prepare('SELECT * FROM plans WHERE id = ?').get(id) as PlanRow;
  if (!plan) {
    throw new BusinessError(404, 40402, '计划不存在');
  }

  const current: string = plan.status;

  // BR-12: 状态机校验
  const validTransitions: Record<string, string[]> = {
    [PlanStatus.NOT_STARTED]: [PlanStatus.IN_PROGRESS],
    [PlanStatus.IN_PROGRESS]: [PlanStatus.COMPLETED, PlanStatus.OVERDUE, PlanStatus.OVERDUE_WARNING, PlanStatus.TERMINATED],
    [PlanStatus.OVERDUE_WARNING]: [PlanStatus.OVERDUE, PlanStatus.COMPLETED, PlanStatus.TERMINATED],
    [PlanStatus.OVERDUE]: [PlanStatus.COMPLETED, PlanStatus.TERMINATED],
  };

  const allowed: string[] = validTransitions[current] || [];
  if (!allowed.includes(newStatus)) {
    throw brError('BR12');
  }

  // BR-02: 状态→进行中时 budget_id 必填
  if (newStatus === PlanStatus.IN_PROGRESS && !plan.budget_id) {
    throw brError('BR02');
  }

  db.prepare('UPDATE plans SET status = ?, updated_at = ? WHERE id = ?').run(newStatus, formatDate(), id);

  return db.prepare('SELECT * FROM plans WHERE id = ?').get(id) as PlanRow;
}

/**
 * 更新计划进度 — 触发 BR-06: 重算目标进度
 */
export function updatePlanProgress(id: string, progress: number): PlanRow {
  const plan: PlanRow = db.prepare('SELECT * FROM plans WHERE id = ?').get(id) as PlanRow;
  if (!plan) {
    throw new BusinessError(404, 40402, '计划不存在');
  }

  const clampedProgress: number = Math.max(0, Math.min(100, progress));

  db.prepare('UPDATE plans SET progress = ?, updated_at = ? WHERE id = ?').run(clampedProgress, formatDate(), id);

  // BR-06: 触发目标进度重算
  goalService.recalculateGoalProgress(plan.goal_id);

  return db.prepare('SELECT * FROM plans WHERE id = ?').get(id) as PlanRow;
}
