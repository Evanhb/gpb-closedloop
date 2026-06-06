// ============================================================
// 部门管理
// ============================================================

import { db } from '../db';
import { generateId, formatDate } from '../utils/helpers';
import { BusinessError } from '../utils/errors';
import { DepartmentRow, UserRow } from '../types';

/**
 * 分页查询部门列表
 */
export function getDepartments(
  page: number = 1,
  pageSize: number = 20,
  filters: { parent_id?: string } = {}
): { items: DepartmentRow[]; total: number; page: number; pageSize: number } {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.parent_id !== undefined) {
    conditions.push('parent_id = ?');
    params.push(filters.parent_id);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total: number = (
    db.prepare(`SELECT COUNT(*) as count FROM departments ${whereClause}`).get(...params) as { count: number }
  ).count;

  const offset: number = (page - 1) * pageSize;
  const items: DepartmentRow[] = db.prepare(
    `SELECT * FROM departments ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, pageSize, offset) as DepartmentRow[];

  return { items, total, page, pageSize };
}

/**
 * 获取所有部门（不分页，用于下拉选择）
 */
export function getAllDepartments(): DepartmentRow[] {
  return db.prepare('SELECT * FROM departments ORDER BY name ASC').all() as DepartmentRow[];
}

/**
 * 获取部门详情
 */
export function getDepartmentById(id: string): DepartmentRow & { members: Omit<UserRow, 'password_hash'>[] } {
  const dept: DepartmentRow | undefined = db.prepare('SELECT * FROM departments WHERE id = ?').get(id) as DepartmentRow | undefined;
  if (!dept) {
    throw new BusinessError(404, 40405, '部门不存在');
  }

  const members: (UserRow & { department_name: string })[] = db.prepare(
    'SELECT * FROM users WHERE department_id = ?'
  ).all(id) as (UserRow & { department_name: string })[];

  // 移除 password_hash
  const safeMembers: Omit<UserRow, 'password_hash'>[] = members.map(({ password_hash: _ph, ...rest }) => rest);

  return { ...dept, members: safeMembers };
}

/**
 * 创建部门
 */
export function createDepartment(data: { name: string; parent_id?: string | null; manager_id?: string | null; labor_rate?: number }): DepartmentRow {
  const id: string = generateId();
  const now: string = formatDate();

  db.prepare(
    `INSERT INTO departments (id, name, parent_id, manager_id, labor_rate, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, data.name, data.parent_id ?? null, data.manager_id ?? null, data.labor_rate ?? 0, now, now);

  return db.prepare('SELECT * FROM departments WHERE id = ?').get(id) as DepartmentRow;
}

/**
 * 更新部门
 */
export function updateDepartment(id: string, data: { name?: string; parent_id?: string | null; manager_id?: string | null; labor_rate?: number }): DepartmentRow {
  const dept: DepartmentRow = db.prepare('SELECT * FROM departments WHERE id = ?').get(id) as DepartmentRow;
  if (!dept) {
    throw new BusinessError(404, 40405, '部门不存在');
  }

  const fields: string[] = [];
  const params: unknown[] = [];

  if (data.name !== undefined) { fields.push('name = ?'); params.push(data.name); }
  if (data.parent_id !== undefined) { fields.push('parent_id = ?'); params.push(data.parent_id); }
  if (data.manager_id !== undefined) { fields.push('manager_id = ?'); params.push(data.manager_id); }
  if (data.labor_rate !== undefined) { fields.push('labor_rate = ?'); params.push(data.labor_rate); }

  if (fields.length === 0) {
    return dept;
  }

  fields.push('updated_at = ?');
  params.push(formatDate());
  params.push(id);

  db.prepare(`UPDATE departments SET ${fields.join(', ')} WHERE id = ?`).run(...params);

  return db.prepare('SELECT * FROM departments WHERE id = ?').get(id) as DepartmentRow;
}

/**
 * 删除部门
 */
export function deleteDepartment(id: string): void {
  const dept: DepartmentRow = db.prepare('SELECT * FROM departments WHERE id = ?').get(id) as DepartmentRow;
  if (!dept) {
    throw new BusinessError(404, 40405, '部门不存在');
  }

  // 检查是否有子部门
  const childCount: number = (
    db.prepare('SELECT COUNT(*) as count FROM departments WHERE parent_id = ?').get(id) as { count: number }
  ).count;
  if (childCount > 0) {
    throw new BusinessError(409, 40903, '该部门下存在子部门，无法删除');
  }

  // 检查是否有用户
  const userCount: number = (
    db.prepare('SELECT COUNT(*) as count FROM users WHERE department_id = ?').get(id) as { count: number }
  ).count;
  if (userCount > 0) {
    throw new BusinessError(409, 40904, '该部门下存在用户，无法删除');
  }

  db.prepare('DELETE FROM departments WHERE id = ?').run(id);
}
