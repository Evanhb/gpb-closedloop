// ============================================================
// 工具函数
// ============================================================

import { v4 as uuidv4 } from 'uuid';

/**
 * 生成 UUID v4
 */
export function generateId(): string {
  return uuidv4();
}

/**
 * 将 Date 格式化为 ISO 字符串
 */
export function formatDate(date: Date = new Date()): string {
  return date.toISOString();
}

/**
 * 安全解析 assistant_ids JSON 字符串
 */
export function parseAssistantIds(jsonStr: string): string[] {
  if (!jsonStr) return [];
  try {
    const parsed: unknown = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * 将 assistant_ids 数组序列化为 JSON 字符串
 */
export function stringifyAssistantIds(ids: string[]): string {
  return JSON.stringify(ids || []);
}
