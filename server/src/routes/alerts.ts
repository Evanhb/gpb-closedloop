// ============================================================
// 预警路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import * as alertService from '../services/alertService';

const router = Router();

/**
 * GET /api/alerts — 预警列表
 */
router.get('/', authenticate, (req: Request, res: Response): void => {
  try {
    const page: number = parseInt(req.query.page as string) || 1;
    const pageSize: number = parseInt(req.query.pageSize as string) || 20;
    const filters = {
      status: req.query.status as string | undefined,
      type: req.query.type as string | undefined,
    };

    const result = alertService.getAlerts(req.user!.userId, page, pageSize, filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/alerts/unread-count — 未读数量
 */
router.get('/unread-count', authenticate, (req: Request, res: Response): void => {
  try {
    const count: number = alertService.getUnreadCount(req.user!.userId);
    res.json({ code: 0, data: { count }, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PATCH /api/alerts/:id/read — 标记已读
 */
router.patch('/:id/read', authenticate, (req: Request, res: Response): void => {
  try {
    const alert = alertService.markRead(req.params.id);
    res.json({ code: 0, data: alert, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PATCH /api/alerts/read-all — 全部标记已读
 */
router.patch('/read-all', authenticate, (req: Request, res: Response): void => {
  try {
    const count: number = alertService.markAllRead(req.user!.userId);
    res.json({ code: 0, data: { count }, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
