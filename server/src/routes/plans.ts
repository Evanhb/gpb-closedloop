// ============================================================
// 计划路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/permission';
import * as planService from '../services/planService';
import { createPlanSchema, updatePlanSchema } from '../validators/planValidator';

const router = Router();

/**
 * GET /api/plans — 计划列表
 */
router.get('/', authenticate, (req: Request, res: Response): void => {
  try {
    const page: number = parseInt(req.query.page as string) || 1;
    const pageSize: number = parseInt(req.query.pageSize as string) || 20;
    const filters = {
      status: req.query.status as string | undefined,
      plan_level: req.query.plan_level as string | undefined,
      owner_id: req.query.owner_id as string | undefined,
      goal_id: req.query.goal_id as string | undefined,
    };

    const result = planService.getPlans(page, pageSize, filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * POST /api/plans — 创建计划
 */
router.post('/', authenticate, authorize('超级管理员', '部门负责人'), (req: Request, res: Response): void => {
  try {
    const { error } = createPlanSchema.validate(req.body);
    if (error) throw error;

    const plan = planService.createPlan(req.body);
    res.status(201).json({ code: 0, data: plan, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/plans/:id — 计划详情
 */
router.get('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const plan = planService.getPlanById(req.params.id);
    res.json({ code: 0, data: plan, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PUT /api/plans/:id — 更新计划
 */
router.put('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const { error } = updatePlanSchema.validate(req.body);
    if (error) throw error;

    const plan = planService.updatePlan(req.params.id, req.body);
    res.json({ code: 0, data: plan, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PATCH /api/plans/:id/status — 变更状态
 */
router.patch('/:id/status', authenticate, (req: Request, res: Response): void => {
  try {
    const { status } = req.body;
    if (!status) {
      res.status(400).json({ code: 400, data: null, message: 'status为必填项' });
      return;
    }

    const plan = planService.updatePlanStatus(req.params.id, status);
    res.json({ code: 0, data: plan, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PATCH /api/plans/:id/progress — 更新进度
 */
router.patch('/:id/progress', authenticate, (req: Request, res: Response): void => {
  try {
    const { progress } = req.body;
    if (typeof progress !== 'number') {
      res.status(400).json({ code: 400, data: null, message: 'progress必须为数字' });
      return;
    }

    const plan = planService.updatePlanProgress(req.params.id, progress);
    res.json({ code: 0, data: plan, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
