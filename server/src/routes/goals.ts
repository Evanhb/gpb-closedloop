// ============================================================
// 目标路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/permission';
import * as goalService from '../services/goalService';
import { createGoalSchema, updateGoalSchema } from '../validators/goalValidator';

const router = Router();

/**
 * GET /api/goals — 目标列表（分页+筛选）
 */
router.get('/', authenticate, (req: Request, res: Response): void => {
  try {
    const page: number = parseInt(req.query.page as string) || 1;
    const pageSize: number = parseInt(req.query.pageSize as string) || 20;
    const filters = {
      status: req.query.status as string | undefined,
      goal_type: req.query.goal_type as string | undefined,
      department_id: req.query.department_id as string | undefined,
      period: req.query.period as string | undefined,
    };

    const result = goalService.getGoals(page, pageSize, filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * POST /api/goals — 创建目标
 */
router.post('/', authenticate, authorize('超级管理员', '部门负责人'), (req: Request, res: Response): void => {
  try {
    const { error } = createGoalSchema.validate(req.body);
    if (error) throw error;

    const goal = goalService.createGoal(req.body);
    res.status(201).json({ code: 0, data: goal, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/goals/:id — 目标详情
 */
router.get('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const goal = goalService.getGoalById(req.params.id);
    res.json({ code: 0, data: goal, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PUT /api/goals/:id — 更新目标
 */
router.put('/:id', authenticate, authorize('超级管理员', '部门负责人'), (req: Request, res: Response): void => {
  try {
    const { error } = updateGoalSchema.validate(req.body);
    if (error) throw error;

    const goal = goalService.updateGoal(req.params.id, req.body);
    res.json({ code: 0, data: goal, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PATCH /api/goals/:id/void — 作废目标
 */
router.patch('/:id/void', authenticate, authorize('超级管理员', '部门负责人'), (req: Request, res: Response): void => {
  try {
    const goal = goalService.voidGoal(req.params.id);
    res.json({ code: 0, data: goal, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * POST /api/goals/:id/review — 复盘（AI占位）
 */
router.post('/:id/review', authenticate, (req: Request, res: Response): void => {
  try {
    const result = goalService.reviewGoal(req.params.id);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
