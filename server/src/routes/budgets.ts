// ============================================================
// 预算路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/permission';
import * as budgetService from '../services/budgetService';
import { createBudgetSchema, updateBudgetSchema } from '../validators/budgetValidator';

const router = Router();

/**
 * GET /api/budgets — 预算列表
 */
router.get('/', authenticate, (req: Request, res: Response): void => {
  try {
    const page: number = parseInt(req.query.page as string) || 1;
    const pageSize: number = parseInt(req.query.pageSize as string) || 20;
    const filters = {
      status: req.query.status as string | undefined,
      budget_type: req.query.budget_type as string | undefined,
      department_id: req.query.department_id as string | undefined,
      goal_id: req.query.goal_id as string | undefined,
    };

    const result = budgetService.getBudgets(page, pageSize, filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * POST /api/budgets — 创建预算
 */
router.post('/', authenticate, authorize('超级管理员', '部门负责人', '财务岗'), (req: Request, res: Response): void => {
  try {
    const { error } = createBudgetSchema.validate(req.body);
    if (error) throw error;

    const budget = budgetService.createBudget(req.body);
    res.status(201).json({ code: 0, data: budget, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/budgets/:id — 预算详情
 */
router.get('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const budget = budgetService.getBudgetById(req.params.id);
    res.json({ code: 0, data: budget, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PUT /api/budgets/:id — 更新预算
 */
router.put('/:id', authenticate, authorize('超级管理员', '部门负责人', '财务岗'), (req: Request, res: Response): void => {
  try {
    const { error } = updateBudgetSchema.validate(req.body);
    if (error) throw error;

    const budget = budgetService.updateBudget(req.params.id, req.body);
    res.json({ code: 0, data: budget, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PATCH /api/budgets/:id/freeze — 冻结预算
 */
router.patch('/:id/freeze', authenticate, authorize('超级管理员', '财务岗'), (req: Request, res: Response): void => {
  try {
    const budget = budgetService.freezeBudget(req.params.id);
    res.json({ code: 0, data: budget, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PATCH /api/budgets/:id/unfreeze — 解冻预算
 */
router.patch('/:id/unfreeze', authenticate, authorize('超级管理员', '财务岗'), (req: Request, res: Response): void => {
  try {
    const budget = budgetService.unfreezeBudget(req.params.id);
    res.json({ code: 0, data: budget, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
