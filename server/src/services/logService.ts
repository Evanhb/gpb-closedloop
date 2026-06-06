// ============================================================
// 操作日志查询
// ============================================================

import { db } from '../db';
import { OperationLogRow } from '../types';

/**
 * 分页查询操作日志
 */
export function getLogs(
  page: number = 1,
  pageSize: number = 20,
  filters: { entity_type?: string; entity_id?: string; operator_id?: string; start_date?: string; end_date?: string } = {}
): { items: OperationLogRow[]; total: number; page: number; pageSize: number } {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.entity_type) {
    conditions.push('entity_type = ?');
    params.push(filters.entity_type);
  }
  if (filters.entity_id) {
    conditions.push('entity_id = ?');
    params.push(filters.entity_id);
  }
  if (filters.operator_id) {
    conditions.push('operator_id = ?');
    params.push(filters.operator_id);
  }
  if (filters.start_date) {
    conditions.push('created_at >= ?');
    params.push(filters.start_date);
  }
  if (filters.end_date) {
    conditions.push('created_at <= ?');
    params.push(filters.end_date);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total: number = (
    db.prepare(`SELECT COUNT(*) as count FROM operation_logs ${whereClause}`).get(...params) as { count: number }
  ).count;

  const offset: number = (page - 1) * pageSize;
  const items: OperationLogRow[] = db.prepare(
    `SELECT * FROM operation_logs ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, pageSize, offset) as OperationLogRow[];

  return { items, total, page, pageSize };
}
