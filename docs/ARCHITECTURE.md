# GPB 经营闭环系统 — 系统架构设计

> **项目代号**: `gpb-closedloop`  
> **架构师**: 高见远（Gao）  
> **版本**: v1.0  
> **日期**: 2025-06-04

---

## 1. 实现方案 + 框架选型

### 1.1 核心技术挑战

| 挑战 | 应对方案 |
|------|---------|
| 15条硬锁规则前后端双向校验 | 后端Service层集中校验 + 前端表单约束 + 中间件拦截，规则枚举统一 |
| 预算余额实时性（BR-04/05/13/14） | 数据库事务保证原子性，消耗写入时同事务扣减余额+刷新状态 |
| 目标进度实时计算（BR-06） | 计划进度变更时触发目标进度重算，非定时轮询 |
| 计划/预算状态自动流转（BR-07/08/13/14） | node-cron 定时任务 + 状态变更事件驱动双保险 |
| 操作日志全量记录（BR-11） | Express中间件AOP拦截所有写操作，自动写入日志表 |
| 角色权限4级隔离 | RBAC中间件 + 前端路由守卫 + 按钮级权限控制 |

### 1.2 框架选型

| 层次 | 框架/库 | 版本 | 选型理由 |
|------|---------|------|---------|
| 前端构建 | Vite | ^5.4 | 极速HMR，开箱即用 |
| 前端框架 | React | ^18.3 | 生态成熟，组件化 |
| UI组件库 | MUI | ^5.15 | 企业级组件完善，主题定制强 |
| CSS方案 | Tailwind CSS | ^3.4 | 原子化CSS，快速布局 |
| 状态管理 | Zustand | ^4.5 | 轻量、无boilerplate、TypeScript友好 |
| 路由 | React Router | ^6.23 | 声明式路由，懒加载 |
| HTTP客户端 | Axios | ^1.7 | 拦截器、取消请求 |
| 后端框架 | Express | ^4.19 | 生态最成熟，中间件丰富 |
| 数据库 | better-sqlite3 | ^11.0 | 同步API、零配置、性能优 |
| 参数校验 | Joi | ^17.13 | 声明式Schema，前后端可共享 |
| 定时任务 | node-cron | ^3.0 | cron表达式，轻量 |
| ID生成 | uuid | ^9.0 | UUID v4 |

### 1.3 项目目录结构（Monorepo）

```
gpb-closedloop/                    # 项目根目录
├── package.json                   # Workspace根配置
├── client/                        # 前端工程
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── index.html
│   └── src/
│       ├── main.tsx               # React入口
│       ├── App.tsx                # 根组件
│       ├── router.tsx             # 路由配置
│       ├── types/                 # TS类型定义
│       ├── stores/                # Zustand状态
│       ├── api/                   # API客户端
│       ├── hooks/                 # 自定义Hooks
│       ├── components/            # 组件
│       │   ├── Layout/            # 布局组件
│       │   ├── Common/            # 通用组件
│       │   └── Business/          # 业务选择器组件
│       ├── pages/                 # 页面组件
│       │   ├── Dashboard/         # 工作台
│       │   ├── Goals/             # 目标管理
│       │   ├── Plans/             # 计划管理
│       │   ├── Budgets/           # 预算管理
│       │   ├── Reports/           # 报表中心
│       │   └── System/            # 系统管理
│       ├── utils/                 # 工具函数
│       └── styles/                # 全局样式
├── server/                        # 后端工程
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts               # 服务入口
│       ├── app.ts                 # Express实例
│       ├── config/                # 配置
│       ├── db/                    # 数据库
│       ├── middleware/            # 中间件
│       ├── routes/                # 路由
│       ├── services/              # 业务逻辑
│       ├── validators/            # 参数校验
│       ├── jobs/                  # 定时任务
│       ├── types/                 # TS类型
│       └── utils/                 # 工具函数
└── docs/                          # 文档
```

### 1.4 前端路由结构

```
/                           → 重定向到 /dashboard
/dashboard                  → 工作台
/goals                      → 目标列表
/goals/:id                  → 目标详情
/goals/new                  → 创建目标
/goals/:id/edit             → 编辑目标
/plans                      → 计划列表
/plans/:id                  → 计划详情
/plans/new                  → 创建计划
/plans/:id/edit             → 编辑计划
/budgets                    → 预算列表
/budgets/:id                → 预算详情
/budgets/new                → 创建预算
/budgets/:id/edit           → 编辑预算
/reports                    → 报表中心
/reports/daily              → AI日报
/reports/weekly             → AI周报
/reports/monthly            → AI月报
/reports/trinity            → 三位一体报表
/system                     → 系统管理
/system/departments         → 部门管理
/system/users               → 用户管理
/system/roles               → 角色权限
/system/logs                → 操作日志
/login                      → 登录页
```

### 1.5 后端API路由结构

```
POST   /api/auth/login                 # 登录
POST   /api/auth/logout                # 登出
GET    /api/auth/me                    # 当前用户信息

GET    /api/goals                      # 目标列表（支持筛选）
POST   /api/goals                      # 创建目标
GET    /api/goals/:id                  # 目标详情
PUT    /api/goals/:id                  # 更新目标
PATCH  /api/goals/:id/void             # 作废目标
POST   /api/goals/:id/review           # 目标复盘

GET    /api/plans                      # 计划列表（支持筛选）
POST   /api/plans                      # 创建计划
GET    /api/plans/:id                  # 计划详情
PUT    /api/plans/:id                  # 更新计划
PATCH  /api/plans/:id/status           # 变更计划状态
PATCH  /api/plans/:id/progress         # 更新计划进度

GET    /api/budgets                    # 预算列表（支持筛选）
POST   /api/budgets                    # 创建预算
GET    /api/budgets/:id                # 预算详情
PUT    /api/budgets/:id                # 更新预算
PATCH  /api/budgets/:id/freeze         # 冻结预算
PATCH  /api/budgets/:id/unfreeze       # 解冻预算

POST   /api/consumptions               # 创建消耗记录
GET    /api/consumptions               # 消耗记录列表
GET    /api/consumptions/by-budget/:id  # 按预算查消耗

GET    /api/users                      # 用户列表
POST   /api/users                      # 创建用户
GET    /api/users/:id                  # 用户详情
PUT    /api/users/:id                  # 更新用户

GET    /api/departments                # 部门列表
POST   /api/departments                # 创建部门
GET    /api/departments/:id            # 部门详情
PUT    /api/departments/:id            # 更新部门

GET    /api/reports/daily              # 日报
GET    /api/reports/weekly             # 周报
GET    /api/reports/monthly            # 月报
GET    /api/reports/trinity            # 三位一体报表

GET    /api/alerts                     # 预警列表
PATCH  /api/alerts/:id/read            # 标记已读
PATCH  /api/alerts/read-all            # 全部已读

POST   /api/ai/decompose-goal          # AI目标拆解
POST   /api/ai/generate-report         # AI生成报告
POST   /api/ai/smart-alert             # AI智能预警

GET    /api/logs                       # 操作日志列表
```

---

## 2. 文件列表及相对路径

### 2.1 根目录配置

| 文件路径 | 说明 |
|---------|------|
| `package.json` | Workspace根配置，scripts统一启动 |
| `.gitignore` | Git忽略配置 |

### 2.2 前端文件

| 文件路径 | 说明 |
|---------|------|
| `client/package.json` | 前端依赖声明 |
| `client/vite.config.ts` | Vite构建配置 |
| `client/tailwind.config.ts` | Tailwind CSS配置 |
| `client/tsconfig.json` | TypeScript配置 |
| `client/index.html` | HTML入口 |
| `client/src/main.tsx` | React挂载入口 |
| `client/src/App.tsx` | 根组件（Provider包裹） |
| `client/src/router.tsx` | 路由配置 |
| `client/src/styles/global.css` | 全局样式+Tailwind指令 |
| **类型定义** | |
| `client/src/types/common.ts` | 通用类型（枚举、分页、API响应） |
| `client/src/types/goal.ts` | 目标相关类型 |
| `client/src/types/plan.ts` | 计划相关类型 |
| `client/src/types/budget.ts` | 预算相关类型 |
| `client/src/types/user.ts` | 用户/部门/日志/预警类型 |
| **状态管理** | |
| `client/src/stores/authStore.ts` | 认证状态 |
| `client/src/stores/goalStore.ts` | 目标状态 |
| `client/src/stores/planStore.ts` | 计划状态 |
| `client/src/stores/budgetStore.ts` | 预算状态 |
| `client/src/stores/alertStore.ts` | 预警状态 |
| **API客户端** | |
| `client/src/api/client.ts` | Axios实例+拦截器 |
| `client/src/api/goals.ts` | 目标API |
| `client/src/api/plans.ts` | 计划API |
| `client/src/api/budgets.ts` | 预算API |
| `client/src/api/consumptions.ts` | 消耗记录API |
| `client/src/api/users.ts` | 用户API |
| `client/src/api/departments.ts` | 部门API |
| `client/src/api/reports.ts` | 报表API |
| `client/src/api/alerts.ts` | 预警API |
| `client/src/api/ai.ts` | AI功能API |
| `client/src/api/auth.ts` | 认证API |
| **Hooks** | |
| `client/src/hooks/useAuth.ts` | 认证Hook |
| `client/src/hooks/usePermission.ts` | 权限判断Hook |
| **布局组件** | |
| `client/src/components/Layout/AppLayout.tsx` | 主布局（侧边栏+顶栏+内容区） |
| `client/src/components/Layout/Sidebar.tsx` | 侧边导航栏 |
| `client/src/components/Layout/Header.tsx` | 顶部栏（用户信息+通知） |
| **通用组件** | |
| `client/src/components/Common/StatusBadge.tsx` | 状态徽章 |
| `client/src/components/Common/ConfirmDialog.tsx` | 确认弹窗 |
| `client/src/components/Common/PageHeader.tsx` | 页面标题栏 |
| `client/src/components/Common/LoadingOverlay.tsx` | 加载遮罩 |
| `client/src/components/Common/DataTable.tsx` | 通用数据表格 |
| **业务组件** | |
| `client/src/components/Business/GoalSelector.tsx` | 目标下拉选择器 |
| `client/src/components/Business/BudgetSelector.tsx` | 预算下拉选择器 |
| `client/src/components/Business/UserSelector.tsx` | 人员下拉选择器 |
| `client/src/components/Business/DepartmentSelector.tsx` | 部门下拉选择器 |
| `client/src/components/Business/ConsumptionForm.tsx` | 消耗录入表单 |
| **页面：工作台** | |
| `client/src/pages/Dashboard/index.tsx` | 工作台主页 |
| **页面：目标管理** | |
| `client/src/pages/Goals/GoalList.tsx` | 目标列表 |
| `client/src/pages/Goals/GoalDetail.tsx` | 目标详情 |
| `client/src/pages/Goals/GoalForm.tsx` | 创建/编辑目标 |
| `client/src/pages/Goals/GoalReview.tsx` | 目标复盘 |
| **页面：计划管理** | |
| `client/src/pages/Plans/PlanList.tsx` | 计划列表（含日/周/月视图） |
| `client/src/pages/Plans/PlanDetail.tsx` | 计划详情 |
| `client/src/pages/Plans/PlanForm.tsx` | 创建/编辑计划 |
| `client/src/pages/Plans/PlanExecution.tsx` | 任务执行（进度更新+交付物+消耗） |
| **页面：预算管理** | |
| `client/src/pages/Budgets/BudgetList.tsx` | 预算列表 |
| `client/src/pages/Budgets/BudgetDetail.tsx` | 预算详情 |
| `client/src/pages/Budgets/BudgetForm.tsx` | 创建/编辑预算 |
| `client/src/pages/Budgets/ConsumptionEntry.tsx` | 消耗录入页 |
| **页面：报表中心** | |
| `client/src/pages/Reports/DailyReport.tsx` | AI日报 |
| `client/src/pages/Reports/WeeklyReport.tsx` | AI周报 |
| `client/src/pages/Reports/MonthlyReport.tsx` | AI月报 |
| `client/src/pages/Reports/TrinityReport.tsx` | 三位一体报表 |
| **页面：系统管理** | |
| `client/src/pages/System/DepartmentManage.tsx` | 部门管理 |
| `client/src/pages/System/UserManage.tsx` | 用户管理 |
| `client/src/pages/System/RoleManage.tsx` | 角色权限 |
| `client/src/pages/System/OperationLog.tsx` | 操作日志 |
| **页面：登录** | |
| `client/src/pages/Login/index.tsx` | 登录页 |
| **工具函数** | |
| `client/src/utils/constants.ts` | 常量枚举 |
| `client/src/utils/validators.ts` | 前端校验函数 |
| `client/src/utils/formatters.ts` | 格式化函数 |
| `client/src/utils/permissions.ts` | 权限判断函数 |

### 2.3 后端文件

| 文件路径 | 说明 |
|---------|------|
| `server/package.json` | 后端依赖声明 |
| `server/tsconfig.json` | TypeScript配置 |
| `server/src/index.ts` | 服务启动入口 |
| `server/src/app.ts` | Express应用配置 |
| **配置** | |
| `server/src/config/index.ts` | 环境配置（端口、密钥、DB路径） |
| **数据库** | |
| `server/src/db/index.ts` | better-sqlite3连接实例 |
| `server/src/db/schema.ts` | 建表DDL（8张表） |
| `server/src/db/seed.ts` | 种子数据（初始部门+管理员） |
| **中间件** | |
| `server/src/middleware/auth.ts` | JWT认证中间件 |
| `server/src/middleware/permission.ts` | RBAC权限中间件 |
| `server/src/middleware/logger.ts` | 操作日志AOP中间件 |
| `server/src/middleware/errorHandler.ts` | 全局错误处理 |
| **路由** | |
| `server/src/routes/auth.ts` | 认证路由 |
| `server/src/routes/goals.ts` | 目标路由 |
| `server/src/routes/plans.ts` | 计划路由 |
| `server/src/routes/budgets.ts` | 预算路由 |
| `server/src/routes/consumptions.ts` | 消耗记录路由 |
| `server/src/routes/users.ts` | 用户路由 |
| `server/src/routes/departments.ts` | 部门路由 |
| `server/src/routes/reports.ts` | 报表路由 |
| `server/src/routes/alerts.ts` | 预警路由 |
| `server/src/routes/ai.ts` | AI功能路由 |
| `server/src/routes/logs.ts` | 操作日志路由 |
| **服务层** | |
| `server/src/services/goalService.ts` | 目标业务逻辑+进度计算 |
| `server/src/services/planService.ts` | 计划业务逻辑+状态流转 |
| `server/src/services/budgetService.ts` | 预算业务逻辑+余额管理 |
| `server/src/services/consumptionService.ts` | 消耗记录+自动扣减 |
| `server/src/services/userService.ts` | 用户管理 |
| `server/src/services/departmentService.ts` | 部门管理 |
| `server/src/services/reportService.ts` | 报表生成 |
| `server/src/services/alertService.ts` | 预警通知 |
| `server/src/services/aiService.ts` | AI接口占位 |
| `server/src/services/logService.ts` | 操作日志查询 |
| **校验器** | |
| `server/src/validators/goalValidator.ts` | 目标参数校验 |
| `server/src/validators/planValidator.ts` | 计划参数校验 |
| `server/src/validators/budgetValidator.ts` | 预算参数校验 |
| `server/src/validators/consumptionValidator.ts` | 消耗参数校验 |
| **定时任务** | |
| `server/src/jobs/planStatusJob.ts` | 计划状态自动流转（BR-07/08） |
| `server/src/jobs/budgetStatusJob.ts` | 预算状态自动流转（BR-13/14） |
| `server/src/jobs/goalProgressJob.ts` | 目标进度重算+未达标预警（BR-06/09） |
| `server/src/jobs/alertScanJob.ts` | 预警扫描+通知（BR-10） |
| **类型** | |
| `server/src/types/index.ts` | 后端类型定义 |
| **工具** | |
| `server/src/utils/errors.ts` | 自定义错误类 |
| `server/src/utils/helpers.ts` | 工具函数 |

---

## 3. 数据结构和接口

### 3.1 数据实体类型定义

```typescript
// ===== client/src/types/common.ts + server/src/types/index.ts 共享 =====

// ---------- 枚举 ----------

enum GoalPeriod { MONTHLY = '月度', QUARTERLY = '季度', YEARLY = '年度' }
enum GoalStatus { NOT_STARTED = '未开始', IN_PROGRESS = '进行中', COMPLETED = '已完成', NOT_MET = '未达标', VOIDED = '已作废' }
enum GoalType { COMPANY = '公司级', DEPARTMENT = '部门级', PERSONAL = '个人' }

enum PlanStatus { NOT_STARTED = '未开始', IN_PROGRESS = '进行中', OVERDUE_WARNING = '延期预警', OVERDUE = '已逾期', COMPLETED = '已完成', TERMINATED = '已终止' }
enum PlanPriority { HIGH = '高', MEDIUM = '中', LOW = '低' }
enum PlanLevel { MONTHLY = '月度', WEEKLY = '周度', DAILY = '日度' }
enum PlanCreateType { AI_DECOMPOSE = 'AI拆解', LEADER_ASSIGN = '领导下发', SELF_CREATE = '自建' }

enum BudgetType { EXPENSE = '费用', MATERIAL = '物料', LABOR = '工时', OUTSOURCE = '外协' }
enum BudgetStatus { NOT_ACTIVE = '未启用', NORMAL = '正常', NEAR_OVER = '即将超支', OVERSPENT = '已超支', FROZEN = '已冻结' }

enum ConsumptionType { REIMBURSE = '报销', PICK_MATERIAL = '领料', LABOR_INPUT = '工时录入' }

enum UserRole { SUPER_ADMIN = '超级管理员', DEPT_MANAGER = '部门负责人', EMPLOYEE = '普通员工', FINANCE = '财务岗' }

enum AlertType { PLAN_OVERDUE = '计划延期', BUDGET_OVERSPENT = '预算超支', GOAL_LAG = '目标滞后' }
enum AlertStatus { UNREAD = '未读', READ = '已读' }

enum AIReportType { DAILY = '日报', WEEKLY = '周报', MONTHLY = '月报', REVIEW = '复盘' }

// ---------- 通用结构 ----------

interface PaginatedResponse<T> {
  code: number;
  data: {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
  };
  message: string;
}

interface ApiResponse<T> {
  code: number;
  data: T;
  message: string;
}

// ---------- 核心实体 ----------

interface Goal {
  id: string;                    // UUID
  name: string;
  department_id: string;
  owner_id: string;
  period: GoalPeriod;
  metric: string;
  weight: number;                // 0-100, 归一化后总和=100
  progress: number;              // 0-100, 自动计算
  status: GoalStatus;
  goal_type: GoalType;
  parent_goal_id: string | null;
  created_at: string;            // ISO 8601
}

interface Plan {
  id: string;
  goal_id: string;               // 必填 (BR-01)
  budget_id: string | null;      // 执行类必填 (BR-02)
  name: string;
  owner_id: string;
  assistant_ids: string[];
  start_time: string;
  end_time: string;
  priority: PlanPriority;
  description: string;
  progress: number;              // 0-100
  current_issue: string;
  deliverable: string;
  create_type: PlanCreateType;
  plan_level: PlanLevel;
  status: PlanStatus;
  created_at: string;
}

interface Budget {
  id: string;
  name: string;
  department_id: string;
  goal_id: string;               // 必填 (BR-03)
  budget_type: BudgetType;
  total_amount: number;
  used_amount: number;           // 自动累加
  remaining_amount: number;      // 自动计算
  status: BudgetStatus;
  period: GoalPeriod;
  created_at: string;
}

interface BudgetConsumption {
  id: string;
  budget_id: string;
  plan_id: string;
  amount: number;
  type: ConsumptionType;
  description: string;
  operator_id: string;
  created_at: string;
}

// ---------- 辅助实体 ----------

interface Department {
  id: string;
  name: string;
  parent_id: string | null;      // 最多3级
  manager_id: string;
}

interface User {
  id: string;
  name: string;
  department_id: string;
  role: UserRole;
  email: string;
  password_hash: string;         // 仅后端存储
}

interface OperationLog {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  old_value: string | null;      // JSON序列化
  new_value: string | null;      // JSON序列化
  operator_id: string;
  created_at: string;
}

interface AIReport {
  id: string;
  type: AIReportType;
  content: string;
  goal_id: string | null;
  period_start: string;
  period_end: string;
  created_at: string;
}

interface Alert {
  id: string;
  type: AlertType;
  entity_type: string;
  entity_id: string;
  message: string;
  status: AlertStatus;
  target_user_id: string;
  created_at: string;
}
```

### 3.2 数据库Schema（SQLite DDL）

```sql
-- 部门表
CREATE TABLE departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id TEXT,
  manager_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (parent_id) REFERENCES departments(id)
);

-- 用户表
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  department_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('超级管理员','部门负责人','普通员工','财务岗')),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- 目标表
CREATE TABLE goals (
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
);

-- 预算表
CREATE TABLE budgets (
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
);

-- 计划表
CREATE TABLE plans (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL,
  budget_id TEXT,
  name TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  assistant_ids TEXT NOT NULL DEFAULT '[]',   -- JSON数组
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
);

-- 预算消耗记录表
CREATE TABLE budget_consumptions (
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
);

-- 操作日志表
CREATE TABLE operation_logs (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  operator_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (operator_id) REFERENCES users(id)
);

-- 预警通知表
CREATE TABLE alerts (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK(type IN ('计划延期','预算超支','目标滞后')),
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT '未读' CHECK(status IN ('未读','已读')),
  target_user_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (target_user_id) REFERENCES users(id)
);

-- AI报告表
CREATE TABLE ai_reports (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK(type IN ('日报','周报','月报','复盘')),
  content TEXT NOT NULL,
  goal_id TEXT,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (goal_id) REFERENCES goals(id)
);

-- 索引
CREATE INDEX idx_goals_department ON goals(department_id);
CREATE INDEX idx_goals_owner ON goals(owner_id);
CREATE INDEX idx_goals_status ON goals(status);
CREATE INDEX idx_plans_goal ON plans(goal_id);
CREATE INDEX idx_plans_budget ON plans(budget_id);
CREATE INDEX idx_plans_owner ON plans(owner_id);
CREATE INDEX idx_plans_status ON plans(status);
CREATE INDEX idx_plans_end_time ON plans(end_time);
CREATE INDEX idx_budgets_goal ON budgets(goal_id);
CREATE INDEX idx_budgets_department ON budgets(department_id);
CREATE INDEX idx_budgets_status ON budgets(status);
CREATE INDEX idx_consumptions_budget ON budget_consumptions(budget_id);
CREATE INDEX idx_consumptions_plan ON budget_consumptions(plan_id);
CREATE INDEX idx_logs_entity ON operation_logs(entity_type, entity_id);
CREATE INDEX idx_logs_operator ON operation_logs(operator_id);
CREATE INDEX idx_logs_created ON operation_logs(created_at);
CREATE INDEX idx_alerts_user ON alerts(target_user_id, status);
```

### 3.3 API接口定义

#### 认证

| Method | Path | Request | Response | 说明 |
|--------|------|---------|----------|------|
| POST | `/api/auth/login` | `{ email, password }` | `{ code, data: { token, user }, message }` | 登录 |
| POST | `/api/auth/logout` | - | `{ code, data: null, message }` | 登出 |
| GET | `/api/auth/me` | - | `{ code, data: User, message }` | 当前用户 |

#### 目标

| Method | Path | Request | Response | 说明 |
|--------|------|---------|----------|------|
| GET | `/api/goals` | `?page=1&pageSize=20&status=&goal_type=&department_id=&period=` | `PaginatedResponse<Goal>` | 目标列表 |
| POST | `/api/goals` | `CreateGoalDTO` | `ApiResponse<Goal>` | 创建目标 |
| GET | `/api/goals/:id` | - | `ApiResponse<Goal & { plans: Plan[], budgets: Budget[] }>` | 目标详情 |
| PUT | `/api/goals/:id` | `UpdateGoalDTO` | `ApiResponse<Goal>` | 更新目标 |
| PATCH | `/api/goals/:id/void` | - | `ApiResponse<Goal>` | 作废目标 |
| POST | `/api/goals/:id/review` | `{ period_end }` | `ApiResponse<AIReport>` | 目标复盘 |

```
CreateGoalDTO = {
  name: string;           // 必填
  department_id: string;  // 必填
  owner_id: string;       // 必填
  period: GoalPeriod;     // 必填
  metric: string;         // 必填
  weight: number;         // 必填 0-100
  goal_type: GoalType;    // 必填
  parent_goal_id?: string;
}
```

#### 计划

| Method | Path | Request | Response | 说明 |
|--------|------|---------|----------|------|
| GET | `/api/plans` | `?page=1&pageSize=20&status=&plan_level=&owner_id=&goal_id=` | `PaginatedResponse<Plan>` | 计划列表 |
| POST | `/api/plans` | `CreatePlanDTO` | `ApiResponse<Plan>` | 创建计划(BR-01校验) |
| GET | `/api/plans/:id` | - | `ApiResponse<Plan & { consumptions: BudgetConsumption[] }>` | 计划详情 |
| PUT | `/api/plans/:id` | `UpdatePlanDTO` | `ApiResponse<Plan>` | 更新计划 |
| PATCH | `/api/plans/:id/status` | `{ status: PlanStatus }` | `ApiResponse<Plan>` | 变更状态(BR-02校验) |
| PATCH | `/api/plans/:id/progress` | `{ progress: number, current_issue?: string, deliverable?: string }` | `ApiResponse<Plan>` | 更新进度(触发BR-06) |

```
CreatePlanDTO = {
  goal_id: string;          // 必填 (BR-01)
  budget_id?: string;       // 执行类必填 (BR-02)
  name: string;             // 必填
  owner_id: string;         // 必填
  assistant_ids?: string[];
  start_time: string;       // 必填
  end_time: string;         // 必填
  priority: PlanPriority;   // 必填
  description?: string;
  create_type: PlanCreateType;
  plan_level: PlanLevel;    // 必填
}
```

#### 预算

| Method | Path | Request | Response | 说明 |
|--------|------|---------|----------|------|
| GET | `/api/budgets` | `?page=1&pageSize=20&status=&budget_type=&department_id=&goal_id=` | `PaginatedResponse<Budget>` | 预算列表 |
| POST | `/api/budgets` | `CreateBudgetDTO` | `ApiResponse<Budget>` | 创建预算(BR-03校验) |
| GET | `/api/budgets/:id` | - | `ApiResponse<Budget & { consumptions: BudgetConsumption[], related_plans: Plan[] }>` | 预算详情 |
| PUT | `/api/budgets/:id` | `UpdateBudgetDTO` | `ApiResponse<Budget>` | 更新预算 |
| PATCH | `/api/budgets/:id/freeze` | - | `ApiResponse<Budget>` | 冻结 |
| PATCH | `/api/budgets/:id/unfreeze` | - | `ApiResponse<Budget>` | 解冻 |

```
CreateBudgetDTO = {
  name: string;            // 必填
  department_id: string;   // 必填
  goal_id: string;         // 必填 (BR-03)
  budget_type: BudgetType; // 必填
  total_amount: number;    // 必填 > 0
  period: GoalPeriod;      // 必填
}
```

#### 消耗记录

| Method | Path | Request | Response | 说明 |
|--------|------|---------|----------|------|
| GET | `/api/consumptions` | `?budget_id=&plan_id=&page=1&pageSize=20` | `PaginatedResponse<BudgetConsumption>` | 消耗列表 |
| POST | `/api/consumptions` | `CreateConsumptionDTO` | `ApiResponse<BudgetConsumption>` | 创建消耗(BR-04/05校验) |
| GET | `/api/consumptions/by-budget/:id` | - | `ApiResponse<BudgetConsumption[]>` | 按预算查消耗 |

```
CreateConsumptionDTO = {
  budget_id: string;       // 必填
  plan_id: string;         // 必填
  amount: number;          // 必填 > 0
  type: ConsumptionType;   // 必填
  description?: string;
}
```

#### 用户/部门/日志/预警/报表/AI

| Method | Path | Request | Response | 说明 |
|--------|------|---------|----------|------|
| GET | `/api/users` | `?page=1&pageSize=20&department_id=&role=` | `PaginatedResponse<User>` | 用户列表 |
| POST | `/api/users` | `{ name, department_id, role, email, password }` | `ApiResponse<User>` | 创建用户 |
| GET | `/api/users/:id` | - | `ApiResponse<User>` | 用户详情 |
| PUT | `/api/users/:id` | `UpdateUserDTO` | `ApiResponse<User>` | 更新用户 |
| GET | `/api/departments` | - | `ApiResponse<Department[]>` | 部门树 |
| POST | `/api/departments` | `{ name, parent_id?, manager_id }` | `ApiResponse<Department>` | 创建部门 |
| GET | `/api/departments/:id` | - | `ApiResponse<Department>` | 部门详情 |
| PUT | `/api/departments/:id` | `UpdateDepartmentDTO` | `ApiResponse<Department>` | 更新部门 |
| GET | `/api/logs` | `?entity_type=&entity_id=&operator_id=&start_date=&end_date=&page=1` | `PaginatedResponse<OperationLog>` | 日志列表 |
| GET | `/api/alerts` | `?status=未读` | `ApiResponse<Alert[]>` | 预警列表 |
| PATCH | `/api/alerts/:id/read` | - | `ApiResponse<Alert>` | 标记已读 |
| PATCH | `/api/alerts/read-all` | - | `ApiResponse<{ count: number }>` | 全部已读 |
| GET | `/api/reports/daily` | `?date=` | `ApiResponse<AIReport>` | 日报 |
| GET | `/api/reports/weekly` | `?week_start=` | `ApiResponse<AIReport>` | 周报 |
| GET | `/api/reports/monthly` | `?month=` | `ApiResponse<AIReport>` | 月报 |
| GET | `/api/reports/trinity` | `?goal_id=&period_start=&period_end=` | `ApiResponse<AIReport>` | 三位一体报表 |
| POST | `/api/ai/decompose-goal` | `{ goal_id }` | `ApiResponse<{ sub_goals: Goal[], plans: Plan[] }>` | AI拆解(占位) |
| POST | `/api/ai/generate-report` | `{ type, goal_id?, period_start, period_end }` | `ApiResponse<AIReport>` | AI生成报告(占位) |
| POST | `/api/ai/smart-alert` | - | `ApiResponse<{ alerts: Alert[] }>` | AI预警(占位) |

---

## 4. 程序调用流程

### 4.1 核心闭环时序图

```mermaid
sequenceDiagram
    actor Admin as 管理层
    participant FE as 前端React
    participant API as Express路由层
    participant GS as GoalService
    participant BS as BudgetService
    participant PS as PlanService
    participant CS as ConsumptionService
    participant DB as SQLite
    participant LOG as Logger中间件
    participant ALERT as AlertService
    participant JOB as 定时任务

    %% 1. 创建目标
    Admin->>FE: 点击「创建目标」
    FE->>API: POST /api/goals {name, department_id, ...}
    API->>LOG: AOP记录操作日志
    API->>GS: createGoal(data)
    GS->>GS: BR-15校验: 数据完整性
    GS->>DB: INSERT INTO goals
    GS-->>API: Goal对象
    API-->>FE: {code:0, data: Goal}
    FE-->>Admin: 目标创建成功

    %% 2. 创建预算(挂接目标)
    Admin->>FE: 点击「创建预算」
    FE->>API: POST /api/budgets {goal_id, total_amount, ...}
    API->>LOG: AOP记录操作日志
    API->>BS: createBudget(data)
    BS->>BS: BR-03校验: goal_id必填+目标存在
    BS->>BS: BR-15校验: 不可孤立
    BS->>DB: INSERT INTO budgets (remaining=total)
    BS-->>API: Budget对象
    API-->>FE: {code:0, data: Budget}
    FE-->>Admin: 预算创建成功

    %% 3. 创建计划(绑定目标+预算)
    Admin->>FE: 点击「创建计划」
    FE->>FE: BR-01前端: goal_id下拉必选
    FE->>API: POST /api/plans {goal_id, budget_id, ...}
    API->>LOG: AOP记录操作日志
    API->>PS: createPlan(data)
    PS->>PS: BR-01校验: goal_id必填+目标存在
    PS->>PS: BR-02校验: 状态→进行中时budget_id必填
    PS->>PS: BR-15校验: 不可孤立
    PS->>DB: INSERT INTO plans
    PS-->>API: Plan对象
    API-->>FE: {code:0, data: Plan}
    FE-->>Admin: 计划创建成功

    %% 4. 启动执行(BR-02硬锁)
    Admin->>FE: 点击「开始执行」
    FE->>FE: BR-02前端: budget_id为空则disabled
    FE->>API: PATCH /api/plans/:id/status {status:'进行中'}
    API->>PS: updatePlanStatus(id, '进行中')
    PS->>PS: BR-02后端: budget_id为空则抛403
    PS->>PS: BR-12校验: 状态流转合法性
    PS->>DB: UPDATE plans SET status='进行中'
    PS-->>API: Plan对象
    API-->>FE: {code:0, data: Plan}
    FE-->>Admin: 计划开始执行

    %% 5. 消耗预算(BR-04/05)
    Admin->>FE: 录入预算消耗
    FE->>API: POST /api/consumptions {budget_id, plan_id, amount}
    API->>CS: createConsumption(data)
    CS->>CS: BR-05校验: 余额不足→抛403
    CS->>CS: BR-04: 事务内扣减余额
    CS->>DB: BEGIN TRANSACTION
    CS->>DB: INSERT INTO budget_consumptions
    CS->>DB: UPDATE budgets SET used_amount+=amount, remaining_amount-=amount
    CS->>CS: BR-13: 余额<20%→status='即将超支'
    CS->>CS: BR-14: 余额≤0→status='已超支'
    CS->>DB: UPDATE budgets SET status=...
    CS->>DB: COMMIT
    CS->>CS: BR-10: 超支→触发通知
    CS->>ALERT: 发送预警通知(主管+财务)
    ALERT->>DB: INSERT INTO alerts
    CS-->>API: Consumption对象
    API-->>FE: {code:0, data: Consumption}
    FE-->>Admin: 消耗录入成功

    %% 6. 更新进度→触发BR-06
    Admin->>FE: 更新计划进度
    FE->>API: PATCH /api/plans/:id/progress {progress:80}
    API->>PS: updatePlanProgress(id, 80)
    PS->>DB: UPDATE plans SET progress=80
    PS->>GS: recalculateGoalProgress(goal_id)
    GS->>DB: SELECT plans WHERE goal_id=?
    GS->>GS: BR-06: progress = Σ(计划完成率×权重)/Σ权重
    GS->>DB: UPDATE goals SET progress=...
    GS->>GS: BR-09: 周期结束+progress<100→标记未达标
    GS-->>PS: 新进度
    PS-->>API: Plan对象
    API-->>FE: {code:0, data: Plan}
    FE-->>Admin: 进度更新成功

    %% 7. 定时任务(BR-07/08)
    JOB->>PS: scanPlanStatus()
    PS->>DB: SELECT plans WHERE end_time接近/已过
    PS->>PS: BR-07: 截止前24h→延期预警
    PS->>PS: BR-08: 已过期→已逾期
    PS->>DB: UPDATE plans SET status=...
    PS->>ALERT: 生成预警通知
    ALERT->>DB: INSERT INTO alerts

    %% 8. 周期复盘
    Admin->>FE: 点击「复盘」
    FE->>API: POST /api/goals/:id/review
    API->>GS: reviewGoal(id)
    GS->>DB: 查询目标+计划+预算全量数据
    GS->>GS: AI生成复盘报告(占位)
    GS->>DB: INSERT INTO ai_reports
    GS-->>API: AIReport
    API-->>FE: {code:0, data: AIReport}
    FE-->>Admin: 复盘报告展示
```

---

## 5. 任务列表（有序、含依赖关系）

| Task ID | 任务名 | 描述 | 依赖 | 优先级 | 涉及文件数 |
|---------|-------|------|------|--------|-----------|
| T01 | 项目基础设施 | 所有配置文件 + 前后端入口文件 + 数据库Schema + 种子数据 | 无 | P0 | 17 |
| T02 | 后端全量 | 服务端类型定义 + 数据库操作 + 全部路由 + 全部Service + 校验器 + 中间件 + 定时任务 + 工具类 | T01 | P0 | 27 |
| T03 | 前端数据层与骨架 | 前端类型定义 + Zustand Store + API客户端 + 路由 + Layout + 公共组件 + Hooks + 工具函数 + 登录页 + 全局样式 | T01 | P0 | 33 |
| T04 | 前端业务页面全量 | 工作台 + 目标管理(4页) + 计划管理(4页) + 预算管理(4页) + 报表中心(4页) + 系统管理(4页) + 业务组件 | T03 | P0 | 25 |
| T05 | 业务规则硬锁 + 集成联调 | 15条BR前后端双向校验强化 + 权限完善 + 定时任务验证 + 端到端联调 + 错误处理补全 | T02, T04 | P0 | 跨前后端 |

### T01 详细文件清单（17个文件）

```
package.json
.gitignore
client/package.json
client/vite.config.ts
client/tailwind.config.ts
client/tsconfig.json
client/index.html
client/src/main.tsx
client/src/App.tsx
client/src/styles/global.css
server/package.json
server/tsconfig.json
server/src/index.ts
server/src/app.ts
server/src/config/index.ts
server/src/db/index.ts
server/src/db/schema.ts
server/src/db/seed.ts
```

### T02 详细文件清单（27个文件）

```
server/src/types/index.ts
server/src/utils/errors.ts
server/src/utils/helpers.ts
server/src/middleware/auth.ts
server/src/middleware/permission.ts
server/src/middleware/logger.ts
server/src/middleware/errorHandler.ts
server/src/routes/auth.ts
server/src/routes/goals.ts
server/src/routes/plans.ts
server/src/routes/budgets.ts
server/src/routes/consumptions.ts
server/src/routes/users.ts
server/src/routes/departments.ts
server/src/routes/reports.ts
server/src/routes/alerts.ts
server/src/routes/ai.ts
server/src/routes/logs.ts
server/src/services/goalService.ts
server/src/services/planService.ts
server/src/services/budgetService.ts
server/src/services/consumptionService.ts
server/src/services/userService.ts
server/src/services/departmentService.ts
server/src/services/reportService.ts
server/src/services/alertService.ts
server/src/services/aiService.ts
server/src/services/logService.ts
server/src/validators/goalValidator.ts
server/src/validators/planValidator.ts
server/src/validators/budgetValidator.ts
server/src/validators/consumptionValidator.ts
server/src/jobs/planStatusJob.ts
server/src/jobs/budgetStatusJob.ts
server/src/jobs/goalProgressJob.ts
server/src/jobs/alertScanJob.ts
```

### T03 详细文件清单（33个文件）

```
client/src/types/common.ts
client/src/types/goal.ts
client/src/types/plan.ts
client/src/types/budget.ts
client/src/types/user.ts
client/src/stores/authStore.ts
client/src/stores/goalStore.ts
client/src/stores/planStore.ts
client/src/stores/budgetStore.ts
client/src/stores/alertStore.ts
client/src/api/client.ts
client/src/api/auth.ts
client/src/api/goals.ts
client/src/api/plans.ts
client/src/api/budgets.ts
client/src/api/consumptions.ts
client/src/api/users.ts
client/src/api/departments.ts
client/src/api/reports.ts
client/src/api/alerts.ts
client/src/api/ai.ts
client/src/hooks/useAuth.ts
client/src/hooks/usePermission.ts
client/src/router.tsx
client/src/components/Layout/AppLayout.tsx
client/src/components/Layout/Sidebar.tsx
client/src/components/Layout/Header.tsx
client/src/components/Common/StatusBadge.tsx
client/src/components/Common/ConfirmDialog.tsx
client/src/components/Common/PageHeader.tsx
client/src/components/Common/LoadingOverlay.tsx
client/src/components/Common/DataTable.tsx
client/src/pages/Login/index.tsx
client/src/utils/constants.ts
client/src/utils/validators.ts
client/src/utils/formatters.ts
client/src/utils/permissions.ts
```

### T04 详细文件清单（25个文件）

```
client/src/pages/Dashboard/index.tsx
client/src/pages/Goals/GoalList.tsx
client/src/pages/Goals/GoalDetail.tsx
client/src/pages/Goals/GoalForm.tsx
client/src/pages/Goals/GoalReview.tsx
client/src/pages/Plans/PlanList.tsx
client/src/pages/Plans/PlanDetail.tsx
client/src/pages/Plans/PlanForm.tsx
client/src/pages/Plans/PlanExecution.tsx
client/src/pages/Budgets/BudgetList.tsx
client/src/pages/Budgets/BudgetDetail.tsx
client/src/pages/Budgets/BudgetForm.tsx
client/src/pages/Budgets/ConsumptionEntry.tsx
client/src/pages/Reports/DailyReport.tsx
client/src/pages/Reports/WeeklyReport.tsx
client/src/pages/Reports/MonthlyReport.tsx
client/src/pages/Reports/TrinityReport.tsx
client/src/pages/System/DepartmentManage.tsx
client/src/pages/System/UserManage.tsx
client/src/pages/System/RoleManage.tsx
client/src/pages/System/OperationLog.tsx
client/src/components/Business/GoalSelector.tsx
client/src/components/Business/BudgetSelector.tsx
client/src/components/Business/UserSelector.tsx
client/src/components/Business/DepartmentSelector.tsx
client/src/components/Business/ConsumptionForm.tsx
```

### T05 工作范围

- 强化15条BR前后端双向校验逻辑
- 补全权限中间件到所有路由
- 验证定时任务运行正常
- 前后端联调修复（API对接、数据格式对齐）
- 错误边界和异常处理补全
- 预算冻结/解冻逻辑验证
- 操作日志完整性验证

---

## 6. 依赖包列表

### 6.1 前端依赖（client/package.json）

```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.23.1",
    "@mui/material": "^5.15.20",
    "@mui/icons-material": "^5.15.20",
    "@emotion/react": "^11.11.4",
    "@emotion/styled": "^11.11.5",
    "zustand": "^4.5.2",
    "axios": "^1.7.2",
    "dayjs": "^1.11.11",
    "recharts": "^2.12.7"
  },
  "devDependencies": {
    "typescript": "^5.4.5",
    "vite": "^5.4.0",
    "@vitejs/plugin-react": "^4.3.0",
    "tailwindcss": "^3.4.4",
    "postcss": "^8.4.38",
    "autoprefixer": "^10.4.19",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0"
  }
}
```

### 6.2 后端依赖（server/package.json）

```json
{
  "dependencies": {
    "express": "^4.19.2",
    "better-sqlite3": "^11.0.0",
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "joi": "^17.13.1",
    "uuid": "^9.0.1",
    "node-cron": "^3.0.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5"
  },
  "devDependencies": {
    "typescript": "^5.4.5",
    "@types/express": "^4.17.21",
    "@types/better-sqlite3": "^7.6.8",
    "@types/jsonwebtoken": "^9.0.6",
    "@types/bcryptjs": "^2.4.6",
    "@types/uuid": "^9.0.8",
    "@types/node-cron": "^3.0.11",
    "@types/cors": "^2.8.17",
    "tsx": "^4.11.2"
  }
}
```

### 6.3 根目录依赖

```json
{
  "devDependencies": {
    "concurrently": "^8.2.2"
  }
}
```

---

## 7. 共享知识（跨文件约定）

### 7.1 状态枚举统一定义

- 前端：`client/src/types/common.ts` 中定义所有枚举
- 后端：`server/src/types/index.ts` 中定义对应枚举
- **两侧枚举值字符串必须完全一致**，前端为权威源
- 枚举值使用中文（与PRD对齐），如 `'未开始'`、`'进行中'`

### 7.2 API响应格式约定

```typescript
// 成功响应
{ code: 0, data: T, message: "success" }

// 错误响应
{ code: number, data: null, message: "错误描述" }

// 错误码定义
// 0     - 成功
// 400   - 参数错误
// 401   - 未认证
// 403   - 无权限/业务规则拦截（BR-01~15）
// 404   - 资源不存在
// 409   - 状态冲突（BR-12状态流转非法）
// 500   - 服务器内部错误

// 分页响应
{ code: 0, data: { items: T[], total: number, page: number, pageSize: number }, message: "success" }
```

### 7.3 错误码与BR映射

| 错误码 | 对应规则 | 错误消息模板 |
|--------|---------|------------|
| 40301 | BR-01 | 创建计划必须绑定目标ID |
| 40302 | BR-02 | 执行类计划必须绑定预算ID |
| 40303 | BR-03 | 预算必须挂接目标 |
| 40304 | BR-05 | 预算余额不足，禁止新增消耗 |
| 40315 | BR-15 | 不可孤立创建实体 |
| 40901 | BR-12 | 状态流转不合法：从{from}不可变为{to} |

### 7.4 日期格式约定

- 数据库存储：ISO 8601 UTC字符串，如 `2025-06-04T08:00:00.000Z`
- 前端显示：使用dayjs格式化为 `YYYY-MM-DD HH:mm`
- API传输：ISO 8601字符串

### 7.5 ID生成策略

- 所有实体ID使用UUID v4
- 前端不生成ID，全部由后端生成
- 使用 `uuid` 库的 `v4()` 方法

### 7.6 JWT认证约定

- Token有效期：24小时
- Payload：`{ userId: string, role: UserRole }`
- Header：`Authorization: Bearer <token>`
- 签名密钥：从环境变量 `JWT_SECRET` 读取

### 7.7 前端路由守卫约定

- 未登录访问受保护页面 → 重定向到 `/login`
- 无权限访问页面 → 显示403页面
- 路由元信息 `meta: { permission: string }` 声明所需权限

### 7.8 业务规则校验约定

- **前端**：表单级即时校验（必填、类型、格式）+ 操作前校验（BR-01/02/03/15）
- **后端**：Service层集中校验所有BR规则，作为最终防线
- **原则**：前端校验提升体验，后端校验保证数据一致性，不可只依赖前端

---

## 8. 任务依赖图

```mermaid
graph TD
    T01[T01: 项目基础设施] --> T02[T02: 后端全量]
    T01 --> T03[T03: 前端数据层与骨架]
    T03 --> T04[T04: 前端业务页面全量]
    T02 --> T05[T05: 业务规则硬锁+集成联调]
    T04 --> T05

    style T01 fill:#4CAF50,color:#fff
    style T02 fill:#2196F3,color:#fff
    style T03 fill:#2196F3,color:#fff
    style T04 fill:#FF9800,color:#fff
    style T05 fill:#F44336,color:#fff
```

**并行说明**：T02和T03可并行开发（T02不依赖T03，T03不依赖T02），仅需共享API接口契约。

---

## 9. 待明确事项

| # | 事项 | 影响范围 | 建议 |
|---|------|---------|------|
| 1 | JWT密钥管理方式（环境变量 vs 配置文件） | 安全性 | 开发阶段用.env，生产环境用环境变量注入 |
| 2 | 文件上传（交付物）存储方式 | 基础设施 | MVP阶段用本地文件系统，后续接OSS |
| 3 | AI接口占位返回什么格式 | 前后端对接 | 返回mock数据，结构与最终AI输出一致 |
| 4 | 工时单价配置表是否需要独立表 | 数据库设计 | 暂加department表字段`labor_rate`，减少表数量 |
| 5 | 预算消耗的审批流是否MVP必须 | 业务流程 | MVP阶段不做审批流，录入即生效 |
| 6 | 数据导出格式（Excel/PDF） | 报表模块 | MVP阶段仅支持页面查看，导出后续迭代 |
