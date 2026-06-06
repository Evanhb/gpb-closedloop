// ============================================================
// 预算参数校验
// ============================================================

import Joi from 'joi';

export const createBudgetSchema = Joi.object({
  name: Joi.string().min(1).max(200).required().messages({
    'string.empty': '预算名称不能为空',
    'any.required': '预算名称为必填项',
  }),
  department_id: Joi.string().required().messages({
    'any.required': '部门ID为必填项',
  }),
  goal_id: Joi.string().required().messages({
    'any.required': '目标ID为必填项（BR-03）',
  }),
  budget_type: Joi.string().valid('费用', '物料', '工时', '外协').required().messages({
    'any.only': '预算类型必须为 费用/物料/工时/外协',
    'any.required': '预算类型为必填项',
  }),
  total_amount: Joi.number().positive().required().messages({
    'number.positive': '总金额必须大于0',
    'any.required': '总金额为必填项',
  }),
  period: Joi.string().valid('月度', '季度', '年度').required().messages({
    'any.only': '周期必须为 月度/季度/年度',
    'any.required': '周期为必填项',
  }),
});

export const updateBudgetSchema = Joi.object({
  name: Joi.string().min(1).max(200).optional(),
  total_amount: Joi.number().positive().optional().messages({
    'number.positive': '总金额必须大于0',
  }),
  period: Joi.string().valid('月度', '季度', '年度').optional(),
});
