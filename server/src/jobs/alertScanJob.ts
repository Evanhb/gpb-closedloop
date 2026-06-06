// ============================================================
// 预警扫描 + 通知定时任务
// BR-10: 超支/逾期/滞后 → 通知
// ============================================================

import cron from 'node-cron';
import { db } from '../db';
import { formatDate } from '../utils/helpers';
import * as alertService from '../services/alertService';
import { AlertType, PlanRow, BudgetRow, GoalRow } from '../types';

/**
 * 启动预警扫描 — 每天8点执行
 */
export function start(): void {
  // 每天8点执行
  cron.schedule('0 8 * * *', () => {
    console.log('[GPB Job] alertScanJob running at', formatDate());
    scanAlerts();
  });

  console.log('[GPB Job] alertScanJob scheduled (daily at 8:00)');
}

/**
 * 扫描并生成预警通知
 */
function scanAlerts(): void {
  const now: string = new Date().toISOString();
  const next24h: string = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  // 1. 即将到期的计划
  const nearExpiryPlans: PlanRow[] = db.prepare(
    `SELECT * FROM plans WHERE status IN ('进行中', '未开始') AND end_time > ? AND end_time <= ?`
  ).all(now, next24h) as PlanRow[];

  for (const plan of nearExpiryPlans) {
    alertService.sendAlert(
      AlertType.PLAN_OVERDUE,
      'plan',
      plan.id,
      `计划「${plan.name}」将在24小时内到期，请关注`,
      plan.owner_id
    );
  }

  // 2. 余额不足的预算（<30% 为预警线，留出缓冲）
  const lowBudgets: BudgetRow[] = db.prepare(
    `SELECT * FROM budgets WHERE status = '正常' AND remaining_amount < total_amount * 0.3 AND remaining_amount > 0`
  ).all() as BudgetRow[];

  for (const budget of lowBudgets) {
    const planOwner = db.prepare(
      `SELECT DISTINCT owner_id FROM plans WHERE budget_id = ? LIMIT 1`
    ).get(budget.id) as { owner_id: string } | undefined;

    if (planOwner) {
      alertService.sendAlert(
        AlertType.BUDGET_OVERSPENT,
        'budget',
        budget.id,
        `预算「${budget.name}」余额不足30%，剩余金额 ${budget.remaining_amount}`,
        planOwner.owner_id
      );
    }
  }

  // 3. 进度滞后的目标（进度 < 50% 且已过半周期）
  const activeGoals: GoalRow[] = db.prepare(
    `SELECT * FROM goals WHERE status = '进行中'`
  ).all() as GoalRow[];

  for (const goal of activeGoals) {
    const periodEnd: Date | null = calculatePeriodEnd(goal.period, goal.created_at);
    const created: Date = new Date(goal.created_at);

    if (periodEnd) {
      const totalDuration: number = periodEnd.getTime() - created.getTime();
      const elapsed: number = Date.now() - created.getTime();
      const timeProgress: number = totalDuration > 0 ? elapsed / totalDuration : 0;

      // 如果时间进度 > 60% 但目标进度 < 50%，认为滞后
      if (timeProgress > 0.6 && goal.progress < 50) {
        alertService.sendAlert(
          AlertType.GOAL_LAG,
          'goal',
          goal.id,
          `目标「${goal.name}」进度滞后：时间已过 ${Math.round(timeProgress * 100)}%，但进度仅 ${goal.progress}%`,
          goal.owner_id
        );
      }
    }
  }

  console.log(`[GPB Job] Alert scan completed: ${nearExpiryPlans.length} plan alerts, ${lowBudgets.length} budget alerts`);
}

/**
 * 根据 period 和 created_at 计算周期结束时间
 */
function calculatePeriodEnd(period: string, createdAt: string): Date | null {
  const created: Date = new Date(createdAt);

  switch (period) {
    case '月度': {
      return new Date(created.getFullYear(), created.getMonth() + 1, 0, 23, 59, 59);
    }
    case '季度': {
      const quarterEnd: Date = new Date(created);
      quarterEnd.setMonth(quarterEnd.getMonth() + 3);
      return quarterEnd;
    }
    case '年度': {
      return new Date(created.getFullYear(), 11, 31, 23, 59, 59);
    }
    default:
      return null;
  }
}
