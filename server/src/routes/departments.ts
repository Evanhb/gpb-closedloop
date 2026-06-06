// ============================================================
// 部门路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { authorize } from '../middleware/permission';
import * as departmentService from '../services/departmentService';

const router = Router();

/**
 * GET /api/departments — 部门列表
 */
router.get('/', authenticate, (req: Request, res: Response): void => {
  try {
    // 如果请求 all=true，返回全部部门（不分页）
    if (req.query.all === 'true') {
      const items = departmentService.getAllDepartments();
      res.json({ code: 0, data: { items, total: items.length }, message: 'success' });
      return;
    }

    const page: number = parseInt(req.query.page as string) || 1;
    const pageSize: number = parseInt(req.query.pageSize as string) || 20;
    const filters = {
      parent_id: req.query.parent_id as string | undefined,
    };

    const result = departmentService.getDepartments(page, pageSize, filters);
    res.json({ code: 0, data: result, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * POST /api/departments — 创建部门
 */
router.post('/', authenticate, authorize('超级管理员'), (req: Request, res: Response): void => {
  try {
    const { name, parent_id, manager_id, labor_rate } = req.body;
    if (!name) {
      res.status(400).json({ code: 400, data: null, message: '部门名称为必填项' });
      return;
    }

    const dept = departmentService.createDepartment({ name, parent_id, manager_id, labor_rate });
    res.status(201).json({ code: 0, data: dept, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * GET /api/departments/:id — 部门详情
 */
router.get('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const dept = departmentService.getDepartmentById(req.params.id);
    res.json({ code: 0, data: dept, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * PUT /api/departments/:id — 更新部门
 */
router.put('/:id', authenticate, authorize('超级管理员'), (req: Request, res: Response): void => {
  try {
    const dept = departmentService.updateDepartment(req.params.id, req.body);
    res.json({ code: 0, data: dept, message: 'success' });
  } catch (err) {
    throw err;
  }
});

/**
 * DELETE /api/departments/:id — 删除部门
 */
router.delete('/:id', authenticate, authorize('超级管理员'), (req: Request, res: Response): void => {
  try {
    departmentService.deleteDepartment(req.params.id);
    res.json({ code: 0, data: null, message: 'success' });
  } catch (err) {
    throw err;
  }
});

export default router;
