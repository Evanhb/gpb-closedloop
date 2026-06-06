import type { SelectOption } from './validators';

// 目标状态选项
export const GOAL_STATUS_OPTIONS: SelectOption[] = [
  { label: '未开始', value: '未开始' },
  { label: '进行中', value: '进行中' },
  { label: '已完成', value: '已完成' },
  { label: '未达标', value: '未达标' },
  { label: '已作废', value: '已作废' },
];

// 目标类型选项
export const GOAL_TYPE_OPTIONS: SelectOption[] = [
  { label: '公司级', value: '公司级' },
  { label: '部门级', value: '部门级' },
  { label: '个人', value: '个人' },
];

// 目标周期选项
export const GOAL_PERIOD_OPTIONS: SelectOption[] = [
  { label: '月度', value: '月度' },
  { label: '季度', value: '季度' },
  { label: '年度', value: '年度' },
];

// 计划状态选项
export const PLAN_STATUS_OPTIONS: SelectOption[] = [
  { label: '未开始', value: '未开始' },
  { label: '进行中', value: '进行中' },
  { label: '延期预警', value: '延期预警' },
  { label: '已逾期', value: '已逾期' },
  { label: '已完成', value: '已完成' },
  { label: '已终止', value: '已终止' },
];

// 计划优先级选项
export const PLAN_PRIORITY_OPTIONS: SelectOption[] = [
  { label: '高', value: '高' },
  { label: '中', value: '中' },
  { label: '低', value: '低' },
];

// 计划层级选项
export const PLAN_LEVEL_OPTIONS: SelectOption[] = [
  { label: '月度', value: '月度' },
  { label: '周度', value: '周度' },
  { label: '日度', value: '日度' },
];

// 计划创建类型选项
export const PLAN_CREATE_TYPE_OPTIONS: SelectOption[] = [
  { label: 'AI拆解', value: 'AI拆解' },
  { label: '领导下发', value: '领导下发' },
  { label: '自建', value: '自建' },
];

// 预算类型选项
export const BUDGET_TYPE_OPTIONS: SelectOption[] = [
  { label: '费用', value: '费用' },
  { label: '物料', value: '物料' },
  { label: '工时', value: '工时' },
  { label: '外协', value: '外协' },
];

// 预算状态选项
export const BUDGET_STATUS_OPTIONS: SelectOption[] = [
  { label: '未启用', value: '未启用' },
  { label: '正常', value: '正常' },
  { label: '即将超支', value: '即将超支' },
  { label: '已超支', value: '已超支' },
  { label: '已冻结', value: '已冻结' },
];

// 消耗类型选项
export const CONSUMPTION_TYPE_OPTIONS: SelectOption[] = [
  { label: '报销', value: '报销' },
  { label: '领料', value: '领料' },
  { label: '工时录入', value: '工时录入' },
];

// 用户角色选项
export const USER_ROLE_OPTIONS: SelectOption[] = [
  { label: '超级管理员', value: '超级管理员' },
  { label: '部门负责人', value: '部门负责人' },
  { label: '普通员工', value: '普通员工' },
  { label: '财务岗', value: '财务岗' },
];

// 预警类型选项
export const ALERT_TYPE_OPTIONS: SelectOption[] = [
  { label: '计划延期', value: '计划延期' },
  { label: '预算超支', value: '预算超支' },
  { label: '目标滞后', value: '目标滞后' },
];

// 预警状态选项
export const ALERT_STATUS_OPTIONS: SelectOption[] = [
  { label: '未读', value: '未读' },
  { label: '已读', value: '已读' },
];

// AI报表类型选项
export const AI_REPORT_TYPE_OPTIONS: SelectOption[] = [
  { label: '日报', value: '日报' },
  { label: '周报', value: '周报' },
  { label: '月报', value: '月报' },
  { label: '复盘', value: '复盘' },
];

// 分页默认值
export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50];
