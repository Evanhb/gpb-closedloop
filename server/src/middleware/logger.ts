// ============================================================
// 操作日志 AOP 中间件
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { db } from '../db';
import { generateId, formatDate } from '../utils/helpers';

/**
 * logger — AOP 式拦截所有非 GET 请求，写入 operation_logs
 *
 * entity_type: 从 URL 解析（如 /api/goals → goals）
 * entity_id: 从 URL 参数（:id）或 req.body.id 取
 * action: POST=create, PUT/PATCH=update, DELETE=delete
 * old_value: 对 PUT/PATCH 先从 DB 查旧值
 * new_value: req.body
 */
export function logger(req: Request, res: Response, next: NextFunction): void {
  // 仅拦截写请求
  if (req.method === 'GET') {
    next();
    return;
  }

  // 解析 entity_type（取 /api/ 后的第一段路径）
  const urlParts: string[] = req.path.replace(/^\/api\//, '').split('/');
  const entityType: string = urlParts[0] || 'unknown';

  // 解析 action
  let action: string;
  switch (req.method) {
    case 'POST':
      action = 'create';
      break;
    case 'PUT':
    case 'PATCH':
      action = 'update';
      break;
    case 'DELETE':
      action = 'delete';
      break;
    default:
      action = req.method.toLowerCase();
  }

  // Only log if user is authenticated (unauthenticated requests like login have no valid operator_id)
  if (!req.user) {
    next();
    return;
  }

  // 拦截 res.json 来在响应完成后写日志
  const originalJson = res.json.bind(res);
  res.json = function (body: unknown) {
    // 异步写日志，不阻塞响应
    try {
      const entityId: string =
        req.params?.id ||
        (req.body?.id as string) ||
        '';

      const operatorId: string = req.user!.userId;

      // 对 update 请求查旧值
      let oldValue: string | null = null;
      if ((req.method === 'PUT' || req.method === 'PATCH') && entityId) {
        oldValue = fetchOldValue(entityType, entityId);
      }

      const newValue: string | null = Object.keys(req.body || {}).length > 0
        ? JSON.stringify(req.body)
        : null;

      db.prepare(
        `INSERT INTO operation_logs (id, entity_type, entity_id, action, old_value, new_value, operator_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(generateId(), entityType, entityId, action, oldValue, newValue, operatorId, formatDate());
    } catch (err) {
      console.error('[GPB] Failed to write operation log:', err);
    }

    return originalJson(body);
  };

  next();
}

/**
 * 根据 entity_type 和 id 查询旧值
 */
function fetchOldValue(entityType: string, entityId: string): string | null {
  const tableMap: Record<string, string> = {
    goals: 'goals',
    plans: 'plans',
    budgets: 'budgets',
    consumptions: 'budget_consumptions',
    users: 'users',
    departments: 'departments',
    alerts: 'alerts',
  };

  const tableName: string = tableMap[entityType];
  if (!tableName) return null;

  try {
    const row = db.prepare(`SELECT * FROM ${tableName} WHERE id = ?`).get(entityId) as Record<string, unknown> | undefined;
    return row ? JSON.stringify(row) : null;
  } catch {
    return null;
  }
}
