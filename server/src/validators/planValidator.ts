// ============================================================
// 计划参数校验
// ============================================================

import Joi from 'joi';

export const createPlanSchema = Joi.object({
  goal_id: Joi.string().required().messages({
    'any.required': '目标ID为必填项（BR-01）',
  }),
  budget_id: Joi.string().allow(null).optional(),
  name: Joi.string().min(1).max(200).required().messages({
    'string.empty': '计划名称不能为空',
    'any.required': '计划名称为必填项',
  }),
  owner_id: Joi.string().required().messages({
    'any.required': '负责人ID为必填项',
  }),
  assistant_ids: Joi.array().items(Joi.string()).default([]),
  start_time: Joi.string().isoDate().required().messages({
    'any.required': '开始时间为必填项',
  }),
  end_time: Joi.string().isoDate().required().messages({
    'any.required': '结束时间为必填项',
  }),
  priority: Joi.string().valid('高', '中', '低').default('中'),
  description: Joi.string().allow(null).optional(),
  create_type: Joi.string().valid('AI拆解', '领导下发', '自建').default('自建'),
  plan_level: Joi.string().valid('月度', '周度', '日度').required().messages({
    'any.only': '计划级别必须为 月度/周度/日度',
    'any.required': '计划级别为必填项',
  }),
});

export const updatePlanSchema = Joi.object({
  name: Joi.string().min(1).max(200).optional(),
  budget_id: Joi.string().allow(null).optional(),
  owner_id: Joi.string().optional(),
  assistant_ids: Joi.array().items(Joi.string()).optional(),
  start_time: Joi.string().isoDate().optional(),
  end_time: Joi.string().isoDate().optional(),
  priority: Joi.string().valid('高', '中', '低').optional(),
  description: Joi.string().allow(null).optional(),
  plan_level: Joi.string().valid('月度', '周度', '日度').optional(),
  current_issue: Joi.string().allow(null).optional(),
  deliverable: Joi.string().allow(null).optional(),
});
