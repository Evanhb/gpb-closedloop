// ============================================================
// 自定义业务错误类
// ============================================================

/**
 * BusinessError — 携带 HTTP 状态码 + 业务错误码的受控异常
 */
export class BusinessError extends Error {
  public readonly code: number;
  public readonly businessCode: number;

  constructor(code: number, businessCode: number, message: string) {
    super(message);
    this.name = 'BusinessError';
    this.code = code;
    this.businessCode = businessCode;
  }
}

/**
 * 业务规则错误码映射（BR-01 ~ BR-15）
 */
export const BR_ERRORS = {
  BR01: { code: 403, businessCode: 40301, message: '创建计划必须绑定目标ID' },
  BR02: { code: 403, businessCode: 40302, message: '执行类计划必须绑定预算ID' },
  BR03: { code: 403, businessCode: 40303, message: '预算必须挂接目标' },
  BR04: { code: 403, businessCode: 40304, message: '预算余额不足，禁止新增消耗' },
  BR12: { code: 409, businessCode: 40901, message: '状态流转不合法' },
  BR15: { code: 403, businessCode: 40315, message: '不可孤立创建实体' },
} as const;

/**
 * 快捷创建 BusinessError
 */
export function brError(key: keyof typeof BR_ERRORS): BusinessError {
  const { code, businessCode, message } = BR_ERRORS[key];
  return new BusinessError(code, businessCode, message);
}
