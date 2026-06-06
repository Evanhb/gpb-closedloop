// ============================================================
// Chat 意图解析 + 动作路由
// 接收自然语言，解析意图，调用对应Service，返回人话结果
// ============================================================

import * as goalService from './goalService';
import * as planService from './planService';
import * as budgetService from './budgetService';
import * as consumptionService from './consumptionService';
import * as alertService from './alertService';
import * as userService from './userService';
import * as aiService from './aiService';
import { BusinessError } from '../utils/errors';

// ---- 工具 ----

/** 从文本中提取金额数字 */
function extractAmount(text: string): number | null {
  const m = text.match(/(\d+(?:\.\d+)?)\s*万/);
  if (m) return parseFloat(m[1]) * 10000;
  const n = text.match(/(\d+(?:\.\d+)?)\s*元/);
  if (n) return parseFloat(n[1]);
  const raw = text.match(/(\d+(?:\.\d+)?)/);
  return raw ? parseFloat(raw[1]) : null;
}

/** 从文本中提取百分比 */
function extractPercent(text: string): number | null {
  const m = text.match(/(\d+)\s*%/);
  return m ? parseInt(m[1]) : null;
}

/** 从文本中提取名称（在特定关键词后） */
function extractName(text: string, after: string[]): string | null {
  for (const kw of after) {
    const idx = text.indexOf(kw);
    if (idx >= 0) {
      const rest = text.slice(idx + kw.length).trim();
      // 取到下一个分隔符或结尾
      const match = rest.match(/^(.+?)(?:[:：,，\s]|$)/);
      return match ? match[1].trim() : rest.trim() || null;
    }
  }
  return null;
}

/** 从文本中提取优先级 */
function extractPriority(text: string): '高' | '中' | '低' {
  if (/高|紧急|优先/.test(text)) return '高';
  if (/低|不急/.test(text)) return '低';
  return '中';
}

function extractPeriod(text: string): '月度' | '季度' | '年度' {
  if (/季度/.test(text)) return '季度';
  if (/年度|年/.test(text)) return '年度';
  return '月度';
}

function extractPlanLevel(text: string): '月度' | '周度' | '日度' {
  if (/周/.test(text)) return '周度';
  if (/日|每天/.test(text)) return '日度';
  return '月度';
}

function extractBudgetType(text: string): '费用' | '物料' | '工时' | '外协' {
  if (/物料|材料|原料/.test(text)) return '物料';
  if (/工时|人工/.test(text)) return '工时';
  if (/外协|外包/.test(text)) return '外协';
  return '费用';
}

/** 查找第一个匹配关键词的文本位置 */
function hasKeyword(text: string, keywords: string[]): boolean {
  return keywords.some(k => text.includes(k));
}

/** 获取当前用户的默认用户ID（从token中获取） */
let _defaultUserId: string | null = null;
export function setChatContext(userId: string) {
  _defaultUserId = userId;
}

// ---- 意图路由器 ----

interface ChatResult {
  type: 'success' | 'error' | 'info' | 'suggestions';
  message: string;
  data?: unknown;
}

function success(msg: string, data?: unknown): ChatResult {
  return { type: 'success', message: msg, data };
}
function error(msg: string): ChatResult {
  return { type: 'error', message: msg };
}
function info(msg: string, data?: unknown): ChatResult {
  return { type: 'info', message: msg, data };
}

/** 获取当前用户信息 */
function getCurrentUser(userId: string) {
  try {
    return userService.getCurrentUser(userId);
  } catch {
    return null;
  }
}

/** 获取第一个用户（兜底） */
function getAnyUser() {
  const users = userService.getUsers(1, 1, {});
  return users.items.length > 0 ? users.items[0] : null;
}

function resolveUser(userId: string) {
  return getCurrentUser(userId) || getAnyUser();
}

/** 获取第一个部门ID */
function getFirstDepartmentId(): string | null {
  const { db } = require('../db');
  const row = db.prepare('SELECT id FROM departments LIMIT 1').get() as { id: string } | undefined;
  return row?.id || null;
}

/** 获取第一个目标的ID */
function getFirstGoalId(): string | null {
  const { db } = require('../db');
  const row = db.prepare('SELECT id FROM goals LIMIT 1').get() as { id: string } | undefined;
  return row?.id || null;
}

/** 根据名称搜索目标 */
function searchGoalByName(name: string) {
  const { db } = require('../db');
  const rows = db.prepare('SELECT id, name FROM goals WHERE name LIKE ? LIMIT 5').get(`%${name}%`) as { id: string; name: string } | undefined;
  return rows || null;
}

/** 根据名称搜索预算 */
function searchBudgetByName(name: string) {
  const { db } = require('../db');
  const rows = db.prepare('SELECT id, name FROM budgets WHERE name LIKE ? LIMIT 5').get(`%${name}%`) as { id: string; name: string } | undefined;
  return rows || null;
}

// ---- 主动提示生成 ---- 

export function generateGreeting(userId: string): ChatResult {
  const user = resolveUser(userId);
  const unread = alertService.getUnreadCount(user?.id || '');
  const name = user?.name || '用户';

  let msg = `你好 ${name}！我是你的工作助手。`;
  if (unread > 0) {
    msg += ` 你有 ${unread} 条未读预警，需要我帮你看看吗？`;
  }
  msg += `\n\n你可以这样和我对话：`;
  msg += `\n• "创建一个Q3营收目标，负责人张三，周期季度"`;
  msg += `\n• "创建一条计划：Q3展会筹备，挂接在营收目标下"`;
  msg += `\n• "更新展会进度到60%，花了5万预算"`;
  msg += `\n• "看看我有哪些计划"`;
  msg += `\n• "帮我拆解Q3营收目标"`;

  return info(msg, { unreadCount: unread });
}

export function generateSuggestions(userId: string): ChatResult {
  const user = resolveUser(userId);
  const plans = planService.getPlans(1, 5, { owner_id: user?.id });
  const overdue = plans.items.filter(p => p.status === '已逾期' || p.status === '延期预警');
  const inProgress = plans.items.filter(p => p.status === '进行中');

  let msg = '📋 **你的工作概览**\n';
  if (inProgress.length > 0) {
    msg += `\n执行中的计划：${inProgress.length} 条`;
    inProgress.slice(0, 3).forEach(p => {
      msg += `\n  • ${p.name} (进度 ${p.progress}%)`;
    });
  }
  if (overdue.length > 0) {
    msg += `\n\n⚠️ **需要关注的计划**：${overdue.length} 条`;
    overdue.forEach(p => {
      msg += `\n  • ${p.name} (${p.status})`;
    });
  }
  if (inProgress.length === 0 && overdue.length === 0) {
    msg += '\n当前没有执行中的计划。你可以创建一条新计划开始工作。';
  }

  msg += '\n\n**试试对我说：**';
  msg += '\n• "帮我看看预算情况"';
  msg += '\n• "这周的工作总结一下"';
  msg += '\n• "有哪些预警需要处理"';

  return info(msg);
}

// ---- 主入口 ----

export function processMessage(text: string, userId: string): ChatResult {
  // 保存上下文
  setChatContext(userId);
  const user = resolveUser(userId);
  const uid = user?.id || userId;
  const deptId = getFirstDepartmentId() || '';

  try {
    // ==================== 问候 ====================
    if (/^(你好|hi|hello|在吗|hey)/i.test(text.trim())) {
      return generateGreeting(userId);
    }

    // ==================== 主动建议/概览 ====================
    if (hasKeyword(text, ['看看', '工作台', '概览', '总结', '有什么', '建议', 'help', '帮助'])) {
      return generateSuggestions(userId);
    }

    // ==================== 查看目标 ====================
    if (hasKeyword(text, ['查看目标', '目标列表', '有哪些目标', '目标情况', '查看目标'])) {
      const goals = goalService.getGoals(1, 10, {});
      let msg = `📊 **目标列表**（共 ${goals.total} 条）\n`;
      goals.items.forEach(g => {
        msg += `\n• ${g.name} [${g.status}] 进度 ${g.progress}%`;
      });
      if (goals.items.length === 0) msg += '\n还没有创建目标。试试说"创建一个目标"';
      return info(msg, goals);
    }

    // ==================== 查看计划 ====================
    if (hasKeyword(text, ['查看计划', '计划列表', '有哪些计划', '任务列表', '我的任务', '我的计划'])) {
      const plans = planService.getPlans(1, 10, { owner_id: uid });
      let msg = `📋 **你的计划**（共 ${plans.total} 条）\n`;
      plans.items.forEach(p => {
        const flag = p.status === '已逾期' ? '⚠️' : p.status === '延期预警' ? '⚡' : '•';
        msg += `\n${flag} ${p.name} [${p.status}] ${p.progress}%`;
      });
      if (plans.items.length === 0) msg += '\n你还没有计划。试试说"创建一条计划"。';
      return info(msg, plans);
    }

    // ==================== 查看预算 ====================
    if (hasKeyword(text, ['查看预算', '预算列表', '有哪些预算', '预算情况'])) {
      const budgets = budgetService.getBudgets(1, 10, {});
      let msg = `💰 **预算列表**（共 ${budgets.total} 条）\n`;
      budgets.items.forEach(b => {
        const usage = b.total_amount > 0 ? Math.round(b.used_amount / b.total_amount * 100) : 0;
        msg += `\n• ${b.name} [${b.status}] 已用 ${usage}% (${(b.used_amount / 10000).toFixed(1)}万/${(b.total_amount / 10000).toFixed(1)}万)`;
      });
      if (budgets.items.length === 0) msg += '\n还没有创建预算。试试说"创建一个预算"。';
      return info(msg, budgets);
    }

    // ==================== 查看预警 ====================
    if (hasKeyword(text, ['预警', '通知', '提醒', '未读'])) {
      const alerts = alertService.getAlerts(uid, 1, 10);
      let msg = `🔔 **预警通知**（${alerts.total} 条未读）\n`;
      alerts.items.forEach(a => {
        msg += `\n• [${a.type}] ${a.message} (${a.created_at?.slice(0, 10) || ''})`;
      });
      if (alerts.items.length === 0) msg += '\n暂无预警通知，一切正常。';
      return info(msg, alerts);
    }

    // ==================== 创建目标 ====================
    if (hasKeyword(text, ['创建目标', '新建目标', '新增目标', '创建一个目标', '建立一个目标'])) {
      const name = extractName(text, ['创建目标', '新建目标', '新增目标']) || '未命名目标';
      const period = extractPeriod(text);
      const weight = extractAmount(text) ? 50 : 100;
      const goalType = hasKeyword(text, ['公司', '公司级']) ? '公司级'
        : hasKeyword(text, ['部门', '部门级']) ? '部门级'
        : '部门级';

      const goal = goalService.createGoal({
        name,
        department_id: deptId,
        owner_id: uid,
        period,
        metric: text,
        weight,
        goal_type: goalType,
      });

      return success(
        `✅ 已创建${goalType}目标「${goal.name}」\n周期：${goal.period} | 权重：${goal.weight}%\n目标ID：${goal.id.slice(0, 8)}...\n\n现在你可以为这个目标创建计划或预算。`,
        goal
      );
    }

    // ==================== 创建预算 ====================
    if (hasKeyword(text, ['创建预算', '新建预算', '新增预算'])) {
      const name = extractName(text, ['创建预算', '新建预算', '新增预算']) || '未命名预算';
      const budgetType = extractBudgetType(text);
      const totalAmount = extractAmount(text) || 100000;
      const goalId = getFirstGoalId() || '';

      if (!goalId) {
        return error('需要先创建一个目标，才能创建预算（预算必须挂接在目标下）。');
      }

      try {
        const budget = budgetService.createBudget({
          name,
          department_id: deptId,
          goal_id: goalId,
          budget_type: budgetType,
          total_amount: totalAmount,
          period: '月度',
        });

        return success(
          `✅ 已创建${budgetType}预算「${budget.name}」\n总额：${(budget.total_amount / 10000).toFixed(1)}万\n已关联目标，预算余额：${(budget.remaining_amount / 10000).toFixed(1)}万`,
          budget
        );
      } catch (e: unknown) {
        if (e instanceof BusinessError) return error(`创建预算失败：${e.message}`);
        throw e;
      }
    }

    // ==================== 创建计划 ====================
    if (hasKeyword(text, ['创建计划', '新建计划', '新增计划', '创建一条计划', '建立计划'])) {
      const name = extractName(text, ['创建计划', '新建计划', '新增计划', '创建一条计划', '建立计划']) || '未命名计划';
      const planLevel = extractPlanLevel(text);
      const priority = extractPriority(text);
      const goalId = getFirstGoalId() || '';

      if (!goalId) {
        return error('需要先创建一个目标，才能创建计划（计划必须归属目标）。');
      }

      try {
        const plan = planService.createPlan({
          name,
          goal_id: goalId,
          owner_id: uid,
          assistant_ids: [],
          start_time: new Date().toISOString().slice(0, 10),
          end_time: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
          priority,
          plan_level: planLevel,
          create_type: '自建',
          description: text,
        } as any);

        return success(
          `✅ 已创建${planLevel}计划「${plan.name}」\n优先级：${plan.priority} | 状态：${plan.status}\n起止：${plan.start_time} → ${plan.end_time}\n\n现在可以绑定预算后开始执行。`,
          plan
        );
      } catch (e: unknown) {
        if (e instanceof BusinessError) return error(`创建计划失败：${e.message}`);
        throw e;
      }
    }

    // ==================== 更新进度 ====================
    if (hasKeyword(text, ['进度', '更新', '完成'])) {
      const planName = extractName(text, ['进度', '更新', '完成', '计划']);
      const percent = extractPercent(text);

      // 搜索匹配的计划
      const plans = planService.getPlans(1, 20, { owner_id: uid });
      let targetPlan = planName
        ? plans.items.find(p => p.name.includes(planName))
        : plans.items[0];

      if (!targetPlan) {
        return error(`没有找到匹配的计划。你有 ${plans.total} 条计划，能告诉我具体名字吗？`);
      }

      if (percent !== null) {
        try {
          planService.updatePlanProgress(targetPlan.id, percent);
          // BR-06: 目标进度自动更新
          goalService.recalculateGoalProgress(targetPlan.goal_id);

          const updatedPlan = planService.getPlanById(targetPlan.id);
          const statusMsg = percent >= 100 ? '🎉 已完成！' : `当前进度 ${percent}%`;

          return success(
            `✅ 已更新「${targetPlan.name}」进度至 ${percent}%\n${statusMsg}\n\n关联目标进度已同步更新。`,
            updatedPlan
          );
        } catch (e: unknown) {
          if (e instanceof BusinessError) return error(`更新进度失败：${e.message}`);
          throw e;
        }
      }

      return info(`当前「${targetPlan.name}」进度为 ${targetPlan.progress}%。要更新到多少？`);
    }

    // ==================== 消耗预算 ====================
    if (hasKeyword(text, ['消耗', '报销', '付款', '花了', '用了', '支出'])) {
      const budgetName = extractName(text, ['预算', '从']);
      const amount = extractAmount(text);

      if (!amount) return error('请告诉我消耗金额，比如"花了5万"或"报销3000元"。');

      const budget = budgetName ? searchBudgetByName(budgetName) : null;
      const budgetId = budget?.id || '';
      const planId = getFirstGoalId() ? '' : ''; // 简化：用第一个计划的ID

      // 获取第一个执行中的计划
      const plans = planService.getPlans(1, 5, { owner_id: uid, status: '进行中' });
      const targetPlan = plans.items[0];

      if (!budgetId) {
        return error('没有找到匹配的预算。可以试试"查看预算"看看有哪些可用。');
      }

      try {
        const consumption = consumptionService.createConsumption({
          budget_id: budgetId,
          plan_id: targetPlan?.id || planId,
          amount,
          type: '报销',
          description: text,
        } as any, uid);

        return success(
          `✅ 已记录消耗 ${(amount / 10000).toFixed(2)} 万\n` +
          `预算「${budget?.name || '未命名'}」已用金额已更新\n` +
          `关联计划：${targetPlan?.name || '未关联'}`,
          consumption
        );
      } catch (e: unknown) {
        if (e instanceof BusinessError) return error(`消耗失败：${e.message}`);
        throw e;
      }
    }

    // ==================== AI 拆解目标 ====================
    if (hasKeyword(text, ['拆解', '分解目标'])) {
      const goalId = getFirstGoalId();
      if (!goalId) return error('还没有目标可以拆解。先创建一个目标吧。');
      const result = aiService.decomposeGoal(goalId);
      let msg = `🧩 **AI 拆解结果**\n\n建议拆解为以下计划：\n`;
      result.plans.forEach((p, i) => {
        msg += `\n${i + 1}. ${p.name} (${p.plan_level}, ${p.priority}优先级)`;
      });
      msg += `\n\n确认后可以说"创建计划XXX"来逐一或批量创建。`;
      return info(msg, result);
    }

    // ==================== AI 生成报告 ====================
    if (hasKeyword(text, ['日报', '周报', '月报', '报告', '总结一下'])) {
      const type = hasKeyword(text, ['日报', '每日']) ? '日报'
        : hasKeyword(text, ['月报', '月度']) ? '月报'
        : '周报';
      const result = aiService.generateReport(type);
      let msg = `📝 **AI ${type}**\n\n${result.content || '报告生成中...'}`;
      return info(msg, result);
    }

    // ==================== 复盘 ====================
    if (hasKeyword(text, ['复盘', '三位一体', '分析'])) {
      const goalId = getFirstGoalId();
      if (!goalId) return error('还没有目标可以复盘。');
      const result = goalService.reviewGoal(goalId);
      let msg = `📊 **目标复盘**\n\n${result.report || '复盘报告生成中...'}`;
      return info(msg, result);
    }

    // ==================== 默认回复 ====================
    let msg = `收到：${text}\n\n`;
    msg += `我理解了你说的内容，但不确定具体想让我做什么。\n\n`;
    msg += `你可以试试这些指令：\n`;
    msg += `• "创建一个目标：2026年Q3营收目标"`;
    msg += `\n• "创建一条计划：Q3展会筹备"`;
    msg += `\n• "更新进度到60%"`;
    msg += `\n• "看看我的计划"`;
    msg += `\n• "帮我拆解目标"`;
    return info(msg);

  } catch (e: unknown) {
    if (e instanceof BusinessError) {
      return error(`操作被业务规则拦截：${e.message}`);
    }
    console.error('[ChatService Error]', e);
    return error(`处理出错：${e instanceof Error ? e.message : '未知错误'}`);
  }
}
