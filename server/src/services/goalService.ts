// ============================================================
// 目标业务逻辑 + 进度计算
// ============================================================

import { db } from '../db';
import { generateId, formatDate } from '../utils/helpers';
import { BusinessError, brError } from '../utils/errors';
import {
  CreateGoalDTO,
  UpdateGoalDTO,
  GoalRow,
  PlanRow,
  BudgetRow,
  GoalStatus,
} from '../types';

/**
 * 创建目标 — BR-15 校验 department_id 和 owner_id 存在
 */
export function createGoal(dto: CreateGoalDTO): GoalRow {
  // BR-15: 校验关联实体存在性
  const dept = db.prepare('SELECT id FROM departments WHERE id = ?').get(dto.department_id);
  if (!dept) {
    throw brError('BR15');
  }

  const owner = db.prepare('SELECT id FROM users WHERE id = ?').get(dto.owner_id);
  if (!owner) {
    throw brError('BR15');
  }

  const id: string = generateId();
  const now: string = formatDate();

  db.prepare(
    `INSERT INTO goals (id, name, department_id, owner_id, period, metric, weight, progress, status, goal_type, parent_goal_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    dto.name,
    dto.department_id,
    dto.owner_id,
    dto.period,
    dto.metric,
    dto.weight ?? 0,
    0,
    GoalStatus.NOT_STARTED,
    dto.goal_type,
    dto.parent_goal_id ?? null,
    now,
    now
  );

  return getGoalById(id) as GoalRow;
}

/**
 * 分页查询目标列表
 */
export function getGoals(
  page: number = 1,
  pageSize: number = 20,
  filters: { status?: string; goal_type?: string; department_id?: string; period?: string } = {}
): { items: GoalRow[]; total: number; page: number; pageSize: number } {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status) {
    conditions.push('status = ?');
    params.push(filters.status);
  }
  if (filters.goal_type) {
    conditions.push('goal_type = ?');
    params.push(filters.goal_type);
  }
  if (filters.department_id) {
    conditions.push('department_id = ?');
    params.push(filters.department_id);
  }
  if (filters.period) {
    conditions.push('period = ?');
    params.push(filters.period);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total: number = (
    db.prepare(`SELECT COUNT(*) as count FROM goals ${whereClause}`).get(...params) as { count: number }
  ).count;

  const offset: number = (page - 1) * pageSize;
  const items: GoalRow[] = db.prepare(
    `SELECT * FROM goals ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, pageSize, offset) as GoalRow[];

  return { items, total, page, pageSize };
}

/**
 * 获取目标详情（含关联 plans 和 budgets）
 */
export function getGoalById(id: string): GoalRow & { plans: PlanRow[]; budgets: BudgetRow[] } {
  const goal: GoalRow | undefined = db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as GoalRow | undefined;
  if (!goal) {
    throw new BusinessError(404, 40401, '目标不存在');
  }

  const plans: PlanRow[] = db.prepare('SELECT * FROM plans WHERE goal_id = ?').all(id) as PlanRow[];
  const budgets: BudgetRow[] = db.prepare('SELECT * FROM budgets WHERE goal_id = ?').all(id) as BudgetRow[];

  return { ...goal, plans, budgets };
}

/**
 * 更新目标
 */
export function updateGoal(id: string, dto: UpdateGoalDTO): GoalRow {
  const goal: GoalRow | undefined = db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as GoalRow | undefined;
  if (!goal) {
    throw new BusinessError(404, 40401, '目标不存在');
  }

  const fields: string[] = [];
  const params: unknown[] = [];

  if (dto.name !== undefined) { fields.push('name = ?'); params.push(dto.name); }
  if (dto.department_id !== undefined) { fields.push('department_id = ?'); params.push(dto.department_id); }
  if (dto.owner_id !== undefined) { fields.push('owner_id = ?'); params.push(dto.owner_id); }
  if (dto.period !== undefined) { fields.push('period = ?'); params.push(dto.period); }
  if (dto.metric !== undefined) { fields.push('metric = ?'); params.push(dto.metric); }
  if (dto.weight !== undefined) { fields.push('weight = ?'); params.push(dto.weight); }
  if (dto.goal_type !== undefined) { fields.push('goal_type = ?'); params.push(dto.goal_type); }
  if (dto.parent_goal_id !== undefined) { fields.push('parent_goal_id = ?'); params.push(dto.parent_goal_id); }

  if (fields.length === 0) {
    return goal;
  }

  fields.push('updated_at = ?');
  params.push(formatDate());
  params.push(id);

  db.prepare(`UPDATE goals SET ${fields.join(', ')} WHERE id = ?`).run(...params);

  return db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as GoalRow;
}

/**
 * 作废目标 — BR-12 校验：只有 未开始/进行中 可作废
 */
export function voidGoal(id: string): GoalRow {
  const goal: GoalRow = db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as GoalRow;
  if (!goal) {
    throw new BusinessError(404, 40401, '目标不存在');
  }

  const allowedStatuses: string[] = [GoalStatus.NOT_STARTED, GoalStatus.IN_PROGRESS];
  if (!allowedStatuses.includes(goal.status)) {
    throw brError('BR12');
  }

  db.prepare("UPDATE goals SET status = '已作废', updated_at = ? WHERE id = ?").run(formatDate(), id);

  return db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as GoalRow;
}

/**
 * 复盘目标 — AI 占位
 */
export function reviewGoal(id: string): { goal: GoalRow; report: string } {
  const goal: GoalRow = db.prepare('SELECT * FROM goals WHERE id = ?').get(id) as GoalRow;
  if (!goal) {
    throw new BusinessError(404, 40401, '目标不存在');
  }

  // AI 占位：生成 mock 复盘报告
  const report: string = `[AI复盘报告] 目标「${goal.name}」当前进度 ${goal.progress}%，状态 ${goal.status}。建议关注关键里程碑的达成情况。`;

  // 存入 ai_reports 表
  const reportId: string = generateId();
  const now: string = formatDate();
  db.prepare(
    `INSERT INTO ai_reports (id, type, content, goal_id, period_start, period_end, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(reportId, '复盘', report, id, goal.created_at, now, now);

  return { goal, report };
}

/**
 * 重算目标进度 — BR-06: 目标进度 = 计划加权平均
 * progress = Σ(计划progress × 计划权重) / Σ(计划权重)
 * 如果没有计划，progress 保持不变
 * 如果 progress >= 100 → status = '已完成'
 */
export function recalculateGoalProgress(goalId: string): void {
  const plans: PlanRow[] = db.prepare('SELECT * FROM plans WHERE goal_id = ?').all(goalId) as PlanRow[];

  if (plans.length === 0) {
    return; // 没有计划，保持现有进度
  }

  // 使用每个计划的 progress 作为权重因子
  let weightedSum: number = 0;
  let weightSum: number = 0;

  for (const plan of plans) {
    // 使用固定权重 1（简化：每个计划等权）
    // 或者可以使用 plan 的 priority 映射为权重
    const weight: number = 1;
    weightedSum += plan.progress * weight;
    weightSum += weight;
  }

  const newProgress: number = weightSum > 0 ? Math.round(weightedSum / weightSum) : 0;

  // 确定新状态
  let newStatus: string;
  if (newProgress >= 100) {
    newStatus = GoalStatus.COMPLETED;
  } else {
    // 保持原有状态或设为进行中
    const goal: GoalRow = db.prepare('SELECT * FROM goals WHERE id = ?').get(goalId) as GoalRow;
    if (goal.status === GoalStatus.NOT_STARTED && newProgress > 0) {
      newStatus = GoalStatus.IN_PROGRESS;
    } else if (goal.status === GoalStatus.COMPLETED || goal.status === GoalStatus.VOIDED || goal.status === GoalStatus.NOT_MET) {
      // 不覆盖已完成/已作废/未达标状态
      newStatus = goal.status;
    } else {
      newStatus = goal.status === GoalStatus.NOT_STARTED && newProgress > 0
        ? GoalStatus.IN_PROGRESS
        : goal.status;
    }
  }

  db.prepare('UPDATE goals SET progress = ?, status = ?, updated_at = ? WHERE id = ?')
    .run(newProgress, newStatus, formatDate(), goalId);
}
