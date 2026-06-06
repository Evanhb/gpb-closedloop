// ============================================================
// 预算状态自动流转定时任务
// BR-13: 余额<20% → 即将超支
// BR-14: 余额≤0 → 已超支
// ============================================================

import cron from 'node-cron';
import { db } from '../db';
import { formatDate } from '../utils/helpers';
import * as alertService from '../services/alertService';
import { BudgetRow, AlertType } from '../types';

/**
 * 启动预算状态定时扫描 — 每小时执行
 */
export function start(): void {
  // 每小时第5分钟执行
  cron.schedule('5 * * * *', () => {
    console.log('[GPB Job] budgetStatusJob running at', formatDate());
    scanBudgetStatus();
  });

  console.log('[GPB Job] budgetStatusJob scheduled (every hour)');
}

/**
 * 扫描并更新预算状态
 */
function scanBudgetStatus(): void {
  // BR-13: 扫描 status='正常' 且 remaining_amount < total_amount * 0.2 的预算 → 即将超支
  const nearOverBudgets: BudgetRow[] = db.prepare(
    `SELECT * FROM budgets WHERE status = '正常' AND remaining_amount < total_amount * 0.2 AND remaining_amount > 0`
  ).all() as BudgetRow[];

  for (const budget of nearOverBudgets) {
    db.prepare("UPDATE budgets SET status = '即将超支', updated_at = ? WHERE id = ?").run(formatDate(), budget.id);

    // 查询关联计划的owner发送预警
    const planOwner = db.prepare(
      `SELECT DISTINCT owner_id FROM plans WHERE budget_id = ? LIMIT 1`
    ).get(budget.id) as { owner_id: string } | undefined;

    if (planOwner) {
      alertService.sendAlert(
        AlertType.BUDGET_OVERSPENT,
        'budget',
        budget.id,
        `预算「${budget.name}」即将超支，剩余金额 ${budget.remaining_amount}`,
        planOwner.owner_id
      );
    }
    console.log(`[GPB Job] Budget ${budget.id} → 即将超支`);
  }

  // BR-14: 扫描 status='正常' 或 '即将超支' 且 remaining_amount <= 0 的预算 → 已超支
  const overspentBudgets: BudgetRow[] = db.prepare(
    `SELECT * FROM budgets WHERE status IN ('正常', '即将超支') AND remaining_amount <= 0`
  ).all() as BudgetRow[];

  for (const budget of overspentBudgets) {
    db.prepare("UPDATE budgets SET status = '已超支', updated_at = ? WHERE id = ?").run(formatDate(), budget.id);

    const planOwner = db.prepare(
      `SELECT DISTINCT owner_id FROM plans WHERE budget_id = ? LIMIT 1`
    ).get(budget.id) as { owner_id: string } | undefined;

    if (planOwner) {
      alertService.sendAlert(
        AlertType.BUDGET_OVERSPENT,
        'budget',
        budget.id,
        `预算「${budget.name}」已超支，剩余金额 ${budget.remaining_amount}`,
        planOwner.owner_id
      );
    }
    console.log(`[GPB Job] Budget ${budget.id} → 已超支`);
  }
}
