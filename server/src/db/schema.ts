import Database from 'better-sqlite3';

/**
 * Initialize all database tables and indexes.
 * Uses CREATE TABLE IF NOT EXISTS for safe re-execution.
 */
export function initializeSchema(db: Database.Database): void {
  const statements: string[] = [
    // 部门表
    `CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      parent_id TEXT,
      manager_id TEXT,
      labor_rate REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (parent_id) REFERENCES departments(id)
    )`,

    // 用户表
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('超级管理员','部门负责人','普通员工','财务岗')),
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (department_id) REFERENCES departments(id)
    )`,

    // 目标表
    `CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department_id TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      period TEXT NOT NULL CHECK(period IN ('月度','季度','年度')),
      metric TEXT NOT NULL,
      weight REAL NOT NULL DEFAULT 0,
      progress REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT '未开始' CHECK(status IN ('未开始','进行中','已完成','未达标','已作废')),
      goal_type TEXT NOT NULL CHECK(goal_type IN ('公司级','部门级','个人')),
      parent_goal_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (owner_id) REFERENCES users(id),
      FOREIGN KEY (parent_goal_id) REFERENCES goals(id)
    )`,

    // 预算表
    `CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      department_id TEXT NOT NULL,
      goal_id TEXT NOT NULL,
      budget_type TEXT NOT NULL CHECK(budget_type IN ('费用','物料','工时','外协')),
      total_amount REAL NOT NULL,
      used_amount REAL NOT NULL DEFAULT 0,
      remaining_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT '未启用' CHECK(status IN ('未启用','正常','即将超支','已超支','已冻结')),
      period TEXT NOT NULL CHECK(period IN ('月度','季度','年度')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (department_id) REFERENCES departments(id),
      FOREIGN KEY (goal_id) REFERENCES goals(id)
    )`,

    // 计划表
    `CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      goal_id TEXT NOT NULL,
      budget_id TEXT,
      name TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      assistant_ids TEXT NOT NULL DEFAULT '[]',
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('高','中','低')),
      description TEXT,
      progress REAL NOT NULL DEFAULT 0,
      current_issue TEXT,
      deliverable TEXT,
      create_type TEXT NOT NULL DEFAULT '自建' CHECK(create_type IN ('AI拆解','领导下发','自建')),
      plan_level TEXT NOT NULL CHECK(plan_level IN ('月度','周度','日度')),
      status TEXT NOT NULL DEFAULT '未开始' CHECK(status IN ('未开始','进行中','延期预警','已逾期','已完成','已终止')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (goal_id) REFERENCES goals(id),
      FOREIGN KEY (budget_id) REFERENCES budgets(id),
      FOREIGN KEY (owner_id) REFERENCES users(id)
    )`,

    // 预算消耗记录表
    `CREATE TABLE IF NOT EXISTS budget_consumptions (
      id TEXT PRIMARY KEY,
      budget_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('报销','领料','工时录入')),
      description TEXT,
      operator_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (budget_id) REFERENCES budgets(id),
      FOREIGN KEY (plan_id) REFERENCES plans(id),
      FOREIGN KEY (operator_id) REFERENCES users(id)
    )`,

    // 操作日志表
    `CREATE TABLE IF NOT EXISTS operation_logs (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      old_value TEXT,
      new_value TEXT,
      operator_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (operator_id) REFERENCES users(id)
    )`,

    // 预警通知表
    `CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('计划延期','预算超支','目标滞后')),
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT '未读' CHECK(status IN ('未读','已读')),
      target_user_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (target_user_id) REFERENCES users(id)
    )`,

    // AI报告表
    `CREATE TABLE IF NOT EXISTS ai_reports (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('日报','周报','月报','复盘')),
      content TEXT NOT NULL,
      goal_id TEXT,
      period_start TEXT NOT NULL,
      period_end TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (goal_id) REFERENCES goals(id)
    )`,

    // 索引
    `CREATE INDEX IF NOT EXISTS idx_goals_department ON goals(department_id)`,
    `CREATE INDEX IF NOT EXISTS idx_goals_owner ON goals(owner_id)`,
    `CREATE INDEX IF NOT EXISTS idx_goals_status ON goals(status)`,
    `CREATE INDEX IF NOT EXISTS idx_plans_goal ON plans(goal_id)`,
    `CREATE INDEX IF NOT EXISTS idx_plans_budget ON plans(budget_id)`,
    `CREATE INDEX IF NOT EXISTS idx_plans_owner ON plans(owner_id)`,
    `CREATE INDEX IF NOT EXISTS idx_plans_status ON plans(status)`,
    `CREATE INDEX IF NOT EXISTS idx_plans_end_time ON plans(end_time)`,
    `CREATE INDEX IF NOT EXISTS idx_budgets_goal ON budgets(goal_id)`,
    `CREATE INDEX IF NOT EXISTS idx_budgets_department ON budgets(department_id)`,
    `CREATE INDEX IF NOT EXISTS idx_budgets_status ON budgets(status)`,
    `CREATE INDEX IF NOT EXISTS idx_consumptions_budget ON budget_consumptions(budget_id)`,
    `CREATE INDEX IF NOT EXISTS idx_consumptions_plan ON budget_consumptions(plan_id)`,
    `CREATE INDEX IF NOT EXISTS idx_logs_entity ON operation_logs(entity_type, entity_id)`,
    `CREATE INDEX IF NOT EXISTS idx_logs_operator ON operation_logs(operator_id)`,
    `CREATE INDEX IF NOT EXISTS idx_logs_created ON operation_logs(created_at)`,
    `CREATE INDEX IF NOT EXISTS idx_alerts_user ON alerts(target_user_id, status)`,
  ];

  // Execute all DDL statements within a transaction
  const transaction = db.transaction(() => {
    for (const sql of statements) {
      db.exec(sql);
    }
  });
  transaction();

  console.log('[GPB] Database schema initialized successfully');
}
