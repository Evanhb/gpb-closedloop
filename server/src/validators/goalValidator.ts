// ============================================================
// 目标参数校验
// ============================================================

import Joi from 'joi';

export const createGoalSchema = Joi.object({
  name: Joi.string().min(1).max(200).required().messages({
    'string.empty': '目标名称不能为空',
    'any.required': '目标名称为必填项',
  }),
  department_id: Joi.string().required().messages({
    'any.required': '部门ID为必填项',
  }),
  owner_id: Joi.string().required().messages({
    'any.required': '负责人ID为必填项',
  }),
  period: Joi.string().valid('月度', '季度', '年度').required().messages({
    'any.only': '周期必须为 月度/季度/年度',
    'any.required': '周期为必填项',
  }),
  metric: Joi.string().min(1).max(200).required().messages({
    'string.empty': '考核指标不能为空',
    'any.required': '考核指标为必填项',
  }),
  weight: Joi.number().min(0).max(100).default(0),
  goal_type: Joi.string().valid('公司级', '部门级', '个人').required().messages({
    'any.only': '目标类型必须为 公司级/部门级/个人',
    'any.required': '目标类型为必填项',
  }),
  parent_goal_id: Joi.string().allow(null).optional(),
});

export const updateGoalSchema = Joi.object({
  name: Joi.string().min(1).max(200).optional(),
  department_id: Joi.string().optional(),
  owner_id: Joi.string().optional(),
  period: Joi.string().valid('月度', '季度', '年度').optional(),
  metric: Joi.string().min(1).max(200).optional(),
  weight: Joi.number().min(0).max(100).optional(),
  goal_type: Joi.string().valid('公司级', '部门级', '个人').optional(),
  parent_goal_id: Joi.string().allow(null).optional(),
});
