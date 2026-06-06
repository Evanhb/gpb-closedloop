// ============================================================
// AI 功能占位 — 全部返回 mock 数据
// ============================================================

import { generateId, formatDate } from '../utils/helpers';

/**
 * AI 拆解目标 — 返回 mock 拆解结果
 */
export function decomposeGoal(goalId: string): { plans: Array<{ name: string; priority: string; plan_level: string; description: string }> } {
  const plans = [
    { name: '需求分析与方案设计', priority: '高', plan_level: '周度', description: 'AI建议：梳理需求，制定技术方案' },
    { name: '开发与测试', priority: '高', plan_level: '周度', description: 'AI建议：按迭代进行开发和测试' },
    { name: '上线与复盘', priority: '中', plan_level: '日度', description: 'AI建议：部署上线，总结经验' },
  ];

  return { plans };
}

/**
 * AI 生成报告 — 返回 mock 报告
 */
export function generateReport(type: string, goalId?: string): { id: string; type: string; content: string; created_at: string } {
  const reportTemplates: Record<string, string> = {
    '日报': '今日完成3项任务，2项进行中，1项待开始。整体进度符合预期。',
    '周报': '本周完成目标进度的15%，累计达75%。关键里程碑已达成，下周重点推进剩余事项。',
    '月报': '本月目标达成率82%，较上月提升10%。3个计划完成，1个延期，需重点关注。',
    '复盘': '复盘总结：目标执行过程中存在资源分配不均的问题，建议优化人力配置和预算分配策略。',
  };

  const content: string = reportTemplates[type] || '暂无报告内容。';

  return {
    id: generateId(),
    type,
    content,
    created_at: formatDate(),
  };
}

/**
 * AI 智能预警 — 返回 mock 预警
 */
export function smartAlert(): { alerts: Array<{ type: string; message: string; severity: string }> } {
  const alerts = [
    { type: '计划延期', message: 'AI检测到2项计划即将到期，建议提前关注', severity: 'warning' },
    { type: '预算超支', message: 'AI预测1项预算将在3天内超支', severity: 'danger' },
    { type: '目标滞后', message: 'AI检测到1项目标进度落后于预期', severity: 'warning' },
  ];

  return { alerts };
}
