// ============================================================
// 消耗参数校验
// ============================================================

import Joi from 'joi';

export const createConsumptionSchema = Joi.object({
  budget_id: Joi.string().required().messages({
    'any.required': '预算ID为必填项',
  }),
  plan_id: Joi.string().required().messages({
    'any.required': '计划ID为必填项',
  }),
  amount: Joi.number().positive().required().messages({
    'number.positive': '消耗金额必须大于0',
    'any.required': '消耗金额为必填项',
  }),
  type: Joi.string().valid('报销', '领料', '工时录入').required().messages({
    'any.only': '消耗类型必须为 报销/领料/工时录入',
    'any.required': '消耗类型为必填项',
  }),
  description: Joi.string().allow(null).optional(),
});
