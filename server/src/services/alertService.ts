// ============================================================
// 预警通知
// ============================================================

import { db } from '../db';
import { generateId, formatDate } from '../utils/helpers';
import { BusinessError } from '../utils/errors';
import { AlertRow, AlertStatus } from '../types';

/**
 * 发送预警通知 — BR-10
 */
export function sendAlert(
  type: string,
  entityType: string,
  entityId: string,
  message: string,
  targetUserId: string
): AlertRow {
  const id: string = generateId();
  const now: string = formatDate();

  db.prepare(
    `INSERT INTO alerts (id, type, entity_type, entity_id, message, status, target_user_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, type, entityType, entityId, message, AlertStatus.UNREAD, targetUserId, now);

  return db.prepare('SELECT * FROM alerts WHERE id = ?').get(id) as AlertRow;
}

/**
 * 获取用户预警列表
 */
export function getAlerts(
  userId: string,
  page: number = 1,
  pageSize: number = 20,
  filters: { status?: string; type?: string } = {}
): { items: AlertRow[]; total: number; page: number; pageSize: number } {
  const conditions: string[] = ['target_user_id = ?'];
  const params: unknown[] = [userId];

  if (filters.status) {
    conditions.push('status = ?');
    params.push(filters.status);
  }
  if (filters.type) {
    conditions.push('type = ?');
    params.push(filters.type);
  }

  const whereClause: string = `WHERE ${conditions.join(' AND ')}`;

  const total: number = (
    db.prepare(`SELECT COUNT(*) as count FROM alerts ${whereClause}`).get(...params) as { count: number }
  ).count;

  const offset: number = (page - 1) * pageSize;
  const items: AlertRow[] = db.prepare(
    `SELECT * FROM alerts ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, pageSize, offset) as AlertRow[];

  return { items, total, page, pageSize };
}

/**
 * 标记预警已读
 */
export function markRead(id: string): AlertRow {
  const alert: AlertRow = db.prepare('SELECT * FROM alerts WHERE id = ?').get(id) as AlertRow;
  if (!alert) {
    throw new BusinessError(404, 40406, '预警不存在');
  }

  db.prepare("UPDATE alerts SET status = '已读' WHERE id = ?").run(id);

  return db.prepare('SELECT * FROM alerts WHERE id = ?').get(id) as AlertRow;
}

/**
 * 全部标记已读
 */
export function markAllRead(userId: string): number {
  const result = db.prepare("UPDATE alerts SET status = '已读' WHERE target_user_id = ? AND status = '未读'").run(userId);
  return result.changes;
}

/**
 * 获取未读预警数量
 */
export function getUnreadCount(userId: string): number {
  const result = db.prepare(
    "SELECT COUNT(*) as count FROM alerts WHERE target_user_id = ? AND status = '未读'"
  ).get(userId) as { count: number };
  return result.count;
}
