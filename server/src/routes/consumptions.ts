// ============================================================
// 消耗记录路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import * as consumptionService from '../services/consumptionService';
import { createConsumptionSchema } from '../validators/consumptionValidator';

const router = Router();

/**
 * GET /api/consumptions — 消耗记录列表
 */
router.get('/', authenticate, (req: Request, res: Response): void => {
  try {
    const page: number = parseInt(req.query.page as string) || 1;
    const pageSize: number = parseInt(req.query.pageSize as string) || 20;
    const filters = {
      budget_id: req.query.budget_id as string | undefined,
      plan_id: req.query.plan_id as string | undefined,
    };

    const result = consumptionService.getConsumptions(page, pageSize, filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * POST /api/consumptions — 创建消耗记录
 */
router.post('/', authenticate, (req: Request, res: Response): void => {
  try {
    const { error } = createConsumptionSchema.validate(req.body);
    if (error) throw error;

    const consumption = consumptionService.createConsumption(req.body, req.user!.userId);
    res.status(201).json({ code: 0, data: consumption, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/consumptions/by-budget/:id — 按预算查消耗
 */
router.get('/by-budget/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const page: number = parseInt(req.query.page as string) || 1;
    const pageSize: number = parseInt(req.query.pageSize as string) || 20;

    const result = consumptionService.getConsumptionsByBudget(req.params.id, page, pageSize);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
