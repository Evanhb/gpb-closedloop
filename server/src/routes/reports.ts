// ============================================================
// 报表路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/permission';
import * as reportService from '../services/reportService';

const router = Router();

/**
 * GET /api/reports/goal-overview — 目标概览报表
 */
router.get('/goal-overview', authenticate, (req: Request, res: Response): void => {
  try {
    const filters = {
      department_id: req.query.department_id as string | undefined,
      period: req.query.period as string | undefined,
    };

    const result = reportService.getGoalOverview(filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/reports/plan-execution — 计划执行报表
 */
router.get('/plan-execution', authenticate, (req: Request, res: Response): void => {
  try {
    const filters = {
      department_id: req.query.department_id as string | undefined,
      status: req.query.status as string | undefined,
    };

    const result = reportService.getPlanExecution(filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/reports/budget-usage — 预算使用报表
 */
router.get('/budget-usage', authenticate, (req: Request, res: Response): void => {
  try {
    const filters = {
      department_id: req.query.department_id as string | undefined,
      budget_type: req.query.budget_type as string | undefined,
    };

    const result = reportService.getBudgetUsage(filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/reports/consumption-details — 消耗明细报表
 */
router.get('/consumption-details', authenticate, (req: Request, res: Response): void => {
  try {
    const filters = {
      budget_id: req.query.budget_id as string | undefined,
      plan_id: req.query.plan_id as string | undefined,
      start_date: req.query.start_date as string | undefined,
      end_date: req.query.end_date as string | undefined,
    };

    const result = reportService.getConsumptionDetails(filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
