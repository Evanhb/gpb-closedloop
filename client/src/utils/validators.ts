export interface SelectOption {
  label: string;
  value: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/** 校验目标表单 */
export function validateGoal(data: {
  name?: string;
  department_id?: string;
  owner_id?: string;
  period?: string;
  metric?: string;
  weight?: number;
  goal_type?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.name?.trim()) {
    errors.name = '目标名称不能为空';
  }
  if (!data.department_id) {
    errors.department_id = '请选择所属部门';
  }
  if (!data.owner_id) {
    errors.owner_id = '请选择负责人';
  }
  if (!data.period) {
    errors.period = '请选择目标周期';
  }
  if (!data.metric?.trim()) {
    errors.metric = '考核指标不能为空';
  }
  if (data.weight === undefined || data.weight === null) {
    errors.weight = '权重不能为空';
  } else if (data.weight < 0 || data.weight > 100) {
    errors.weight = '权重需在0-100之间';
  }
  if (!data.goal_type) {
    errors.goal_type = '请选择目标类型';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** 校验计划表单 */
export function validatePlan(data: {
  name?: string;
  goal_id?: string;
  owner_id?: string;
  department_id?: string;
  plan_level?: string;
  priority?: string;
  start_date?: string;
  end_date?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.name?.trim()) {
    errors.name = '计划名称不能为空';
  }
  if (!data.goal_id) {
    errors.goal_id = '请选择关联目标';
  }
  if (!data.owner_id) {
    errors.owner_id = '请选择负责人';
  }
  if (!data.department_id) {
    errors.department_id = '请选择所属部门';
  }
  if (!data.plan_level) {
    errors.plan_level = '请选择计划层级';
  }
  if (!data.priority) {
    errors.priority = '请选择优先级';
  }
  if (!data.start_date) {
    errors.start_date = '请选择开始日期';
  }
  if (!data.end_date) {
    errors.end_date = '请选择结束日期';
  }
  if (data.start_date && data.end_date && data.start_date > data.end_date) {
    errors.end_date = '结束日期不能早于开始日期';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** 校验预算表单 */
export function validateBudget(data: {
  name?: string;
  goal_id?: string;
  department_id?: string;
  budget_type?: string;
  total_amount?: number;
  start_date?: string;
  end_date?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.name?.trim()) {
    errors.name = '预算名称不能为空';
  }
  if (!data.goal_id) {
    errors.goal_id = '请选择关联目标';
  }
  if (!data.department_id) {
    errors.department_id = '请选择所属部门';
  }
  if (!data.budget_type) {
    errors.budget_type = '请选择预算类型';
  }
  if (data.total_amount === undefined || data.total_amount === null) {
    errors.total_amount = '预算金额不能为空';
  } else if (data.total_amount <= 0) {
    errors.total_amount = '预算金额必须大于0';
  }
  if (!data.start_date) {
    errors.start_date = '请选择开始日期';
  }
  if (!data.end_date) {
    errors.end_date = '请选择结束日期';
  }
  if (data.start_date && data.end_date && data.start_date > data.end_date) {
    errors.end_date = '结束日期不能早于开始日期';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** 校验消耗记录表单 */
export function validateConsumption(data: {
  budget_id?: string;
  consumption_type?: string;
  amount?: number;
  description?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!data.budget_id) {
    errors.budget_id = '请选择关联预算';
  }
  if (!data.consumption_type) {
    errors.consumption_type = '请选择消耗类型';
  }
  if (data.amount === undefined || data.amount === null) {
    errors.amount = '消耗金额不能为空';
  } else if (data.amount <= 0) {
    errors.amount = '消耗金额必须大于0';
  }
  if (!data.description?.trim()) {
    errors.description = '消耗说明不能为空';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
