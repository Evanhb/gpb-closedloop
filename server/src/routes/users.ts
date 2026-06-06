// ============================================================
// 用户路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/permission';
import * as userService from '../services/userService';

const router = Router();

/**
 * GET /api/users — 用户列表
 */
router.get('/', authenticate, authorize('超级管理员', '部门负责人'), (req: Request, res: Response): void => {
  try {
    const page: number = parseInt(req.query.page as string) || 1;
    const pageSize: number = parseInt(req.query.pageSize as string) || 20;
    const filters = {
      department_id: req.query.department_id as string | undefined,
      role: req.query.role as string | undefined,
    };

    const result = userService.getUsers(page, pageSize, filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * POST /api/users — 创建用户
 */
router.post('/', authenticate, authorize('超级管理员'), (req: Request, res: Response): void => {
  try {
    const { name, email, password, department_id, role } = req.body;
    if (!name || !email || !password || !department_id || !role) {
      res.status(400).json({ code: 400, data: null, message: '缺少必填项' });
      return;
    }

    const user = userService.createUser({ name, email, password, department_id, role });
    res.status(201).json({ code: 0, data: user, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/users/:id — 用户详情
 */
router.get('/:id', authenticate, authorize('超级管理员', '部门负责人'), (req: Request, res: Response): void => {
  try {
    const user = userService.getCurrentUser(req.params.id);
    res.json({ code: 0, data: user, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PUT /api/users/:id — 更新用户
 */
router.put('/:id', authenticate, authorize('超级管理员'), (req: Request, res: Response): void => {
  try {
    const user = userService.updateUser(req.params.id, req.body);
    res.json({ code: 0, data: user, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * DELETE /api/users/:id — 删除用户
 */
router.delete('/:id', authenticate, authorize('超级管理员'), (req: Request, res: Response): void => {
  try {
    userService.deleteUser(req.params.id);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
