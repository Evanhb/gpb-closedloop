// ============================================================
// 用户管理
// ============================================================

import { db } from '../db';
import { generateId, formatDate } from '../utils/helpers';
import { BusinessError } from '../utils/errors';
import { UserRow, DepartmentRow } from '../types';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';

/**
 * 用户登录 — 返回 token + user
 */
export function login(email: string, password: string): { token: string; user: Omit<UserRow, 'password_hash'> & { department_name: string } } {
  const user: UserRow | undefined = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
  if (!user) {
    throw new BusinessError(401, 40101, '邮箱或密码错误');
  }

  const isPasswordValid: boolean = bcrypt.compareSync(password, user.password_hash);
  if (!isPasswordValid) {
    throw new BusinessError(401, 40101, '邮箱或密码错误');
  }

  // 生成 JWT token
  const token: string = jwt.sign(
    { userId: user.id, role: user.role },
    config.jwtSecret,
    { expiresIn: '24h' as const }
  );

  // 查询部门名称
  const dept: DepartmentRow | undefined = db.prepare('SELECT * FROM departments WHERE id = ?').get(user.department_id) as DepartmentRow | undefined;

  const { password_hash: _ph, ...userWithoutPassword } = user;
  return {
    token,
    user: {
      ...userWithoutPassword,
      department_name: dept?.name || '',
    },
  };
}

/**
 * 获取当前用户信息
 */
export function getCurrentUser(userId: string): Omit<UserRow, 'password_hash'> & { department_name: string } {
  const user: UserRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow;
  if (!user) {
    throw new BusinessError(404, 40404, '用户不存在');
  }

  const dept: DepartmentRow | undefined = db.prepare('SELECT * FROM departments WHERE id = ?').get(user.department_id) as DepartmentRow | undefined;

  const { password_hash: _ph, ...userWithoutPassword } = user;
  return {
    ...userWithoutPassword,
    department_name: dept?.name || '',
  };
}

/**
 * 分页查询用户列表
 */
export function getUsers(
  page: number = 1,
  pageSize: number = 20,
  filters: { department_id?: string; role?: string } = {}
): { items: Omit<UserRow, 'password_hash'>[]; total: number; page: number; pageSize: number } {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.department_id) {
    conditions.push('department_id = ?');
    params.push(filters.department_id);
  }
  if (filters.role) {
    conditions.push('role = ?');
    params.push(filters.role);
  }

  const whereClause: string = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const total: number = (
    db.prepare(`SELECT COUNT(*) as count FROM users ${whereClause}`).get(...params) as { count: number }
  ).count;

  const offset: number = (page - 1) * pageSize;
  const rows: UserRow[] = db.prepare(
    `SELECT * FROM users ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, pageSize, offset) as UserRow[];

  const items: Omit<UserRow, 'password_hash'>[] = rows.map(({ password_hash: _ph, ...rest }) => rest);

  return { items, total, page, pageSize };
}

/**
 * 创建用户
 */
export function createUser(data: { name: string; email: string; password: string; department_id: string; role: string }): Omit<UserRow, 'password_hash'> {
  // 检查邮箱唯一性
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(data.email);
  if (existing) {
    throw new BusinessError(409, 40902, '邮箱已存在');
  }

  const id: string = generateId();
  const now: string = formatDate();
  const salt: string = bcrypt.genSaltSync(10);
  const passwordHash: string = bcrypt.hashSync(data.password, salt);

  db.prepare(
    `INSERT INTO users (id, name, department_id, role, email, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, data.name, data.department_id, data.role, data.email, passwordHash, now, now);

  const user: UserRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow;
  const { password_hash: _ph, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

/**
 * 更新用户
 */
export function updateUser(id: string, data: { name?: string; department_id?: string; role?: string; email?: string }): Omit<UserRow, 'password_hash'> {
  const user: UserRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow;
  if (!user) {
    throw new BusinessError(404, 40404, '用户不存在');
  }

  const fields: string[] = [];
  const params: unknown[] = [];

  if (data.name !== undefined) { fields.push('name = ?'); params.push(data.name); }
  if (data.department_id !== undefined) { fields.push('department_id = ?'); params.push(data.department_id); }
  if (data.role !== undefined) { fields.push('role = ?'); params.push(data.role); }
  if (data.email !== undefined) { fields.push('email = ?'); params.push(data.email); }

  if (fields.length === 0) {
    const { password_hash: _ph, ...rest } = user;
    return rest;
  }

  fields.push('updated_at = ?');
  params.push(formatDate());
  params.push(id);

  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...params);

  const updated: UserRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow;
  const { password_hash: _ph, ...rest } = updated;
  return rest;
}

/**
 * 删除用户
 */
export function deleteUser(id: string): void {
  const user: UserRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow;
  if (!user) {
    throw new BusinessError(404, 40404, '用户不存在');
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(id);
}
