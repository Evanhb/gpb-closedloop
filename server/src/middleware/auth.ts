// ============================================================
// JWT 认证中间件
// ============================================================

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { JwtPayload } from '../types';

/**
 * authenticate — 从 Authorization header 提取 Bearer token 并验证
 * 成功后将 payload 挂到 req.user
 */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader: string | undefined = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ code: 401, data: null, message: '缺少认证令牌' });
    return;
  }

  const token: string = authHeader.substring(7);

  try {
    const payload = jwt.verify(token, config.jwtSecret) as JwtPayload;
    req.user = { userId: payload.userId, role: payload.role };
    next();
  } catch {
    res.status(401).json({ code: 401, data: null, message: '认证令牌无效或已过期' });
  }
}
