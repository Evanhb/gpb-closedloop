// ============================================================
// RBAC 权限中间件
// ============================================================

import { Request, Response, NextFunction } from 'express';

/**
 * authorize — 角色鉴权中间件工厂
 * @param roles 允许访问的角色列表
 */
export function authorize(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ code: 401, data: null, message: '未认证' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ code: 403, data: null, message: '权限不足' });
      return;
    }

    next();
  };
}
