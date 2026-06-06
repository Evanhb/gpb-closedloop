import dayjs from 'dayjs';
import type { ChipProps } from '@mui/material';

/** 格式化日期时间为 YYYY-MM-DD HH:mm */
export function formatDate(isoString: string | null | undefined): string {
  if (!isoString) return '-';
  return dayjs(isoString).format('YYYY-MM-DD HH:mm');
}

/** 格式化日期为 YYYY-MM-DD */
export function formatDateOnly(isoString: string | null | undefined): string {
  if (!isoString) return '-';
  return dayjs(isoString).format('YYYY-MM-DD');
}

/** 百分比格式 */
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return `${Math.round(value * 100) / 100}%`;
}

/** 货币格式（人民币） */
export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return `¥${value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** 数字千分位格式 */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return value.toLocaleString('zh-CN');
}

/** 根据状态返回MUI Chip颜色 */
export function getStatusColor(status: string): ChipProps['color'] {
  const colorMap: Record<string, ChipProps['color']> = {
    '进行中': 'primary',
    '已完成': 'success',
    '已逾期': 'error',
    '延期预警': 'warning',
    '未开始': 'default',
    '未达标': 'error',
    '已作废': 'default',
    '已终止': 'default',
    '正常': 'success',
    '即将超支': 'warning',
    '已超支': 'error',
    '已冻结': 'default',
    '未启用': 'default',
    '未读': 'error',
    '已读': 'default',
  };
  return colorMap[status] || 'default';
}

/** 截断文本 */
export function truncateText(text: string, maxLength: number): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}
