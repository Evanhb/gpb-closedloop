// ============================================================
// 计划状态自动流转定时任务
// BR-07: 计划到期前24h → 延期预警
// BR-08: 计划过期 → 已逾期
// ============================================================

import cron from 'node-cron';
import { db } from '../db';
import { formatDate } from '../utils/helpers';
import * as alertService from '../services/alertService';
import { PlanRow, AlertType } from '../types';

/**
 * 启动计划状态定时扫描 — 每小时执行
 */
export function start(): void {
  // 每小时第0分钟执行
  cron.schedule('0 * * * *', () => {
    console.log('[GPB Job] planStatusJob running at', formatDate());
    scanPlanStatus();
  });

  console.log('[GPB Job] planStatusJob scheduled (every hour)');
}

/**
 * 扫描并更新计划状态
 */
function scanPlanStatus(): void {
  const now: string = new Date().toISOString();

  // BR-07: 扫描 status='进行中'且 end_time 在未来24h内的计划 → 延期预警
  const warningTime: string = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const nearExpiryPlans: PlanRow[] = db.prepare(
    `SELECT * FROM plans WHERE status = '进行中' AND end_time > ? AND end_time <= ?`
  ).all(now, warningTime) as PlanRow[];

  for (const plan of nearExpiryPlans) {
    db.prepare("UPDATE plans SET status = '延期预警', updated_at = ? WHERE id = ?").run(formatDate(), plan.id);
    alertService.sendAlert(
      AlertType.PLAN_OVERDUE,
      'plan',
      plan.id,
      `计划「${plan.name}」即将到期，请关注进度`,
      plan.owner_id
    );
    console.log(`[GPB Job] Plan ${plan.id} → 延期预警`);
  }

  // BR-08: 扫描 status='进行中'且 end_time 已过的计划 → 已逾期
  const overduePlans: PlanRow[] = db.prepare(
    `SELECT * FROM plans WHERE status = '进行中' AND end_time <= ?`
  ).all(now) as PlanRow[];

  for (const plan of overduePlans) {
    db.prepare("UPDATE plans SET status = '已逾期', updated_at = ? WHERE id = ?").run(formatDate(), plan.id);
    alertService.sendAlert(
      AlertType.PLAN_OVERDUE,
      'plan',
      plan.id,
      `计划「${plan.name}」已逾期，请尽快处理`,
      plan.owner_id
    );
    console.log(`[GPB Job] Plan ${plan.id} → 已逾期`);
  }

  // 同样检查 延期预警 状态但已过期的计划
  const warningToOverdue: PlanRow[] = db.prepare(
    `SELECT * FROM plans WHERE status = '延期预警' AND end_time <= ?`
  ).all(now) as PlanRow[];

  for (const plan of warningToOverdue) {
    db.prepare("UPDATE plans SET status = '已逾期', updated_at = ? WHERE id = ?").run(formatDate(), plan.id);
    alertService.sendAlert(
      AlertType.PLAN_OVERDUE,
      'plan',
      plan.id,
      `计划「${plan.name}」已逾期，请尽快处理`,
      plan.owner_id
    );
    console.log(`[GPB Job] Plan ${plan.id} (延期预警→已逾期)`);
  }
}
