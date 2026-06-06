// ============================================================
// AI 功能路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import * as aiService from '../services/aiService';

const router = Router();

/**
 * POST /api/ai/decompose/:goalId — AI 拆解目标
 */
router.post('/decompose/:goalId', authenticate, (req: Request, res: Response): void => {
  try {
    const result = aiService.decomposeGoal(req.params.goalId);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * POST /api/ai/report — AI 生成报告
 */
router.post('/report', authenticate, (req: Request, res: Response): void => {
  try {
    const { type, goal_id } = req.body;
    if (!type) {
      res.status(400).json({ code: 400, data: null, message: '报告类型为必填项' });
      return;
    }

    const result = aiService.generateReport(type, goal_id);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/ai/smart-alert — AI 智能预警
 */
router.get('/smart-alert', authenticate, (req: Request, res: Response): void => {
  try {
    const result = aiService.smartAlert();
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
