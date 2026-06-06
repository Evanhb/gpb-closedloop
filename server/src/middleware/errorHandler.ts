// ============================================================
// 全局错误处理中间件
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { BusinessError } from '../utils/errors';
import Joi from 'joi';

/**
 * errorHandler — 统一错误响应
 * - BusinessError → 使用其 code 和 message
 * - Joi 验证错误 → 400 + 详情
 * - 其他 Error → 500 + 通用消息
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  console.error('[GPB] Error:', err.message);

  if (err instanceof BusinessError) {
    res.status(err.code).json({
      code: err.businessCode,
      data: null,
      message: err.message,
    });
    return;
  }

  if (Joi.isError(err)) {
    const details: string = err.details.map((d) => d.message).join('; ');
    res.status(400).json({
      code: 400,
      data: null,
      message: `参数校验失败: ${details}`,
    });
    return;
  }

  res.status(500).json({
    code: 500,
    data: null,
    message: process.env.NODE_ENV === 'production' ? '服务器内部错误' : err.message,
  });
}
