// ============================================================
// 认证路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import * as userService from '../services/userService';

const router = Router();

/**
 * POST /api/auth/login — 登录
 */
router.post('/login', (req: Request, res: Response): void => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ code: 400, data: null, message: '邮箱和密码为必填项' });
      return;
    }

    const result = userService.login(email, password);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * POST /api/auth/logout — 登出（占位）
 */
router.post('/logout', (req: Request, res: Response): void => {
  res.json({ code: 0, data: null, message: '已登出' });
});

/**
 * GET /api/auth/me — 获取当前用户信息
 */
router.get('/me', authenticate, (req: Request, res: Response): void => {
  try {
    const user = userService.getCurrentUser(req.user!.userId);
    res.json({ code: 0, data: user, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
