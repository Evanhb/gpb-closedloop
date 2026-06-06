// ============================================================
// 目标进度重算 + 未达标预警定时任务
// BR-06: 目标进度 = 计划加权平均
// BR-09: 周期结束 + progress < 100 → 未达标
// ============================================================

import cron from 'node-cron';
import { db } from '../db';
import { formatDate } from '../utils/helpers';
import * as goalService from '../services/goalService';
import * as alertService from '../services/alertService';
import { GoalRow, PlanRow, AlertType, GoalStatus } from '../types';

/**
 * 启动目标进度定时扫描 — 每天0点执行
 */
export function start(): void {
  // 每天0点执行
  cron.schedule('0 0 * * *', () => {
    console.log('[GPB Job] goalProgressJob running at', formatDate());
    recalculateAllGoals();
    scanNotMetGoals();
  });

  console.log('[GPB Job] goalProgressJob scheduled (daily at midnight)');
}

/**
 * 对所有进行中的目标重新计算进度（兜底）
 */
function recalculateAllGoals(): void {
  const activeGoals: GoalRow[] = db.prepare(
    `SELECT * FROM goals WHERE status = '进行中'`
  ).all() as GoalRow[];

  for (const goal of activeGoals) {
    try {
      goalService.recalculateGoalProgress(goal.id);
      console.log(`[GPB Job] Recalculated goal ${goal.id} progress`);
    } catch (err) {
      console.error(`[GPB Job] Failed to recalculate goal ${goal.id}:`, err);
    }
  }
}

/**
 * BR-09: 扫描周期结束日期已过且 progress < 100 的目标 → 未达标
 */
function scanNotMetGoals(): void {
  const now: string = new Date().toISOString();

  // 查询所有进行中但周期应该已结束的目标
  // 由于 goals 表没有 end_date 字段，我们通过 period 和 created_at 推算周期结束时间
  const goals: GoalRow[] = db.prepare(
    `SELECT * FROM goals WHERE status = '进行中'`
  ).all() as GoalRow[];

  for (const goal of goals) {
    const periodEnd: Date | null = calculatePeriodEnd(goal.period, goal.created_at);
    if (periodEnd && new Date(now) > periodEnd && goal.progress < 100) {
      db.prepare("UPDATE goals SET status = '未达标', updated_at = ? WHERE id = ?").run(formatDate(), goal.id);

      alertService.sendAlert(
        AlertType.GOAL_LAG,
        'goal',
        goal.id,
        `目标「${goal.name}」周期已结束但进度仅 ${goal.progress}%，标记为未达标`,
        goal.owner_id
      );
      console.log(`[GPB Job] Goal ${goal.id} → 未达标 (progress: ${goal.progress}%)`);
    }
  }
}

/**
 * 根据 period 和 created_at 计算周期结束时间
 */
function calculatePeriodEnd(period: string, createdAt: string): Date | null {
  const created: Date = new Date(createdAt);

  switch (period) {
    case '月度': {
      // 月度：当月最后一天
      return new Date(created.getFullYear(), created.getMonth() + 1, 0, 23, 59, 59);
    }
    case '季度': {
      // 季度：3个月后
      const quarterEnd: Date = new Date(created);
      quarterEnd.setMonth(quarterEnd.getMonth() + 3);
      return quarterEnd;
    }
    case '年度': {
      // 年度：当年最后一天
      return new Date(created.getFullYear(), 11, 31, 23, 59, 59);
    }
    default:
      return null;
  }
}
