import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box, Typography, CircularProgress } from '@mui/material';
import { useAuthStore } from './stores/authStore';
import AppLayout from './components/Layout/AppLayout';
import LoginPage from './pages/Login';

// 工作台
const Dashboard = lazy(() => import('./pages/Dashboard'));

// 懒加载页面组件 — 目标/计划管理 (by software-engineer-4)
const GoalManagement = lazy(() => import('./pages/Goals'));
const GoalDetail = lazy(() => import('./pages/Goals/Detail'));
const PlanManagement = lazy(() => import('./pages/Plans'));
const PlanDetail = lazy(() => import('./pages/Plans/Detail'));

// 懒加载页面组件 — 预算/消耗/预警 (by software-engineer-2-2)
const BudgetManagement = lazy(() => import('./pages/Budgets'));
const BudgetDetail = lazy(() => import('./pages/Budgets/Detail'));
const ConsumptionRecords = lazy(() => import('./pages/Consumptions'));
const AlertCenter = lazy(() => import('./pages/Alerts'));

// 懒加载页面组件 — 系统管理/报表/AI (by software-engineer-3-2)
const UserManagement = lazy(() => import('./pages/System/Users'));
const DepartmentManagement = lazy(() => import('./pages/System/Departments'));
const OperationLogs = lazy(() => import('./pages/System/Logs'));
const GoalOverview = lazy(() => import('./pages/Reports/GoalOverview'));
const PlanExecution = lazy(() => import('./pages/Reports/PlanExecution'));
const BudgetUsage = lazy(() => import('./pages/Reports/BudgetUsage'));
const ConsumptionDetail = lazy(() => import('./pages/Reports/ConsumptionDetail'));
const AIAssistant = lazy(() => import('./pages/AI/Assistant'));

// 占位页面组件（其他工程师负责的页面保持占位）
const PlaceholderPage: React.FC<{ title: string }> = ({ title }) => (
  <Box sx={{ p: 3 }}>
    <Typography variant="h5">{title} - 开发中</Typography>
  </Box>
);

// 懒加载包装器
const LazyPage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Suspense
    fallback={
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    }
  >
    {children}
  </Suspense>
);

// 受保护路由组件
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const AppRouter: React.FC = () => {
  return (
    <Routes>
      {/* 登录页 */}
      <Route path="/login" element={<LoginPage />} />

      {/* 受保护路由 */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<LazyPage><Dashboard /></LazyPage>} />

        {/* 目标管理 */}
        <Route path="goals" element={<LazyPage><GoalManagement /></LazyPage>} />
        <Route path="goals/new" element={<LazyPage><GoalManagement /></LazyPage>} />
        <Route path="goals/:id" element={<LazyPage><GoalDetail /></LazyPage>} />
        <Route path="goals/:id/edit" element={<LazyPage><GoalManagement /></LazyPage>} />

        {/* 计划管理 */}
        <Route path="plans" element={<LazyPage><PlanManagement /></LazyPage>} />
        <Route path="plans/new" element={<LazyPage><PlanManagement /></LazyPage>} />
        <Route path="plans/:id" element={<LazyPage><PlanDetail /></LazyPage>} />
        <Route path="plans/:id/edit" element={<LazyPage><PlanManagement /></LazyPage>} />

        {/* 预算管理 */}
        <Route path="budgets" element={<LazyPage><BudgetManagement /></LazyPage>} />
        <Route path="budgets/new" element={<LazyPage><BudgetManagement /></LazyPage>} />
        <Route path="budgets/:id" element={<LazyPage><BudgetDetail /></LazyPage>} />
        <Route path="budgets/:id/edit" element={<LazyPage><BudgetManagement /></LazyPage>} />

        {/* 消耗记录 */}
        <Route path="consumptions" element={<LazyPage><ConsumptionRecords /></LazyPage>} />

        {/* 预警中心 */}
        <Route path="alerts" element={<LazyPage><AlertCenter /></LazyPage>} />

        {/* 报表中心 — by software-engineer-3-2 */}
        <Route path="reports/goals" element={<LazyPage><GoalOverview /></LazyPage>} />
        <Route path="reports/plans" element={<LazyPage><PlanExecution /></LazyPage>} />
        <Route path="reports/budgets" element={<LazyPage><BudgetUsage /></LazyPage>} />
        <Route path="reports/consumptions" element={<LazyPage><ConsumptionDetail /></LazyPage>} />
        {/* 兼容旧路由 */}
        <Route path="reports/daily" element={<PlaceholderPage title="日报" />} />
        <Route path="reports/weekly" element={<PlaceholderPage title="周报" />} />
        <Route path="reports/monthly" element={<PlaceholderPage title="月报" />} />
        <Route path="reports/trinity" element={<PlaceholderPage title="三位一体报表" />} />

        {/* 系统管理 — by software-engineer-3-2 */}
        <Route path="system/users" element={<LazyPage><UserManagement /></LazyPage>} />
        <Route path="system/departments" element={<LazyPage><DepartmentManagement /></LazyPage>} />
        <Route path="system/logs" element={<LazyPage><OperationLogs /></LazyPage>} />
        <Route path="system/roles" element={<PlaceholderPage title="角色权限" />} />

        {/* AI助手 — by software-engineer-3-2 */}
        <Route path="ai" element={<LazyPage><AIAssistant /></LazyPage>} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default AppRouter;
