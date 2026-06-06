import React, { useEffect, useState } from 'react';
import { Box, Grid, Card, CardContent, Typography, CircularProgress, Divider, Chip, Button } from '@mui/material';
import {
  Flag as GoalIcon,
  Assignment as PlanIcon,
  AccountBalanceWallet as BudgetIcon,
  Notifications as AlertIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useGoalStore } from '../../stores/goalStore';
import { usePlanStore } from '../../stores/planStore';
import { useBudgetStore } from '../../stores/budgetStore';
import { useAlertStore } from '../../stores/alertStore';
import { formatCurrency, formatDate } from '../../utils/formatters';
import StatusBadge from '../../components/Common/StatusBadge';
import type { Plan } from '../../types';

/** 统计卡片 */
const StatCard: React.FC<{
  title: string; value: string; icon: React.ReactNode; color: string; onClick?: () => void;
}> = ({ title, value, icon, color, onClick }) => (
  <Card sx={{ cursor: onClick ? 'pointer' : 'default', '&:hover': onClick ? { boxShadow: 4 } : {} }} onClick={onClick}>
    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ bgcolor: color, borderRadius: 2, p: 1.5, display: 'flex' }}>{icon}</Box>
      <Box>
        <Typography variant="body2" color="text.secondary">{title}</Typography>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>{value}</Typography>
      </Box>
    </CardContent>
  </Card>
);

/** 预警卡片 */
const AlertItem: React.FC<{ alert: any }> = ({ alert }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.8, borderBottom: '1px solid #f0f0f0' }}>
    <StatusBadge status={alert.type} size="small" />
    <Typography variant="body2" sx={{ flex: 1 }} noWrap>{alert.message}</Typography>
    <Typography variant="caption" color="text.secondary">{formatDate(alert.created_at)}</Typography>
  </Box>
);

/** 快速计划卡片 */
const QuickPlan: React.FC<{ plan: Plan }> = ({ plan }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.6, borderBottom: '1px solid #f0f0f0' }}>
    <Chip label={plan.plan_level} size="small" variant="outlined" />
    <Typography variant="body2" sx={{ flex: 1 }} noWrap>{plan.name}</Typography>
    <StatusBadge status={plan.status} size="small" />
    <Typography variant="caption" color="text.secondary">{plan.completion_rate}%</Typography>
  </Box>
);

/** 工作台首页 */
const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { items: goals, fetchItems: fetchGoals } = useGoalStore();
  const { items: plans, fetchItems: fetchPlans } = usePlanStore();
  const { items: budgets, fetchItems: fetchBudgets } = useBudgetStore();
  const { unreadCount, fetchUnreadCount } = useAlertStore();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchGoals({ pageSize: 100 }),
      fetchPlans({ pageSize: 100 }),
      fetchBudgets({ pageSize: 100 }),
      fetchUnreadCount(),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}><CircularProgress /></Box>;
  }

  const inProgressPlans = plans.filter(p => p.status === '进行中');
  const overduePlans = plans.filter(p => p.status === '已逾期' || p.status === '延期预警');
  const overspentBudgets = budgets.filter(b => b.status === '已超支' || b.status === '即将超支');
  const inProgressGoals = goals.filter(g => g.status === '进行中');
  const avgProgress = goals.length > 0 ? Math.round(goals.reduce((s, g) => s + (g.progress || 0), 0) / goals.length) : 0;

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>工作台</Typography>

      {/* 统计卡片 */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="进行中目标"
            value={String(inProgressGoals.length)}
            icon={<GoalIcon sx={{ color: '#fff' }} />}
            color="#1976d2"
            onClick={() => navigate('/goals')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="执行中计划"
            value={String(inProgressPlans.length)}
            icon={<PlanIcon sx={{ color: '#fff' }} />}
            color="#2e7d32"
            onClick={() => navigate('/plans')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="超支/预警预算"
            value={String(overspentBudgets.length)}
            icon={<BudgetIcon sx={{ color: '#fff' }} />}
            color="#ed6c02"
            onClick={() => navigate('/budgets')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="未读预警"
            value={String(unreadCount)}
            icon={<AlertIcon sx={{ color: '#fff' }} />}
            color="#d32f2f"
            onClick={() => navigate('/alerts')}
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* 近期计划 */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>近期计划</Typography>
                <Button size="small" onClick={() => navigate('/plans')}>查看全部</Button>
              </Box>
              <Divider sx={{ mb: 1 }} />
              {plans.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>暂无计划</Typography>}
              {plans.slice(0, 8).map(plan => <QuickPlan key={plan.id} plan={plan} />)}
            </CardContent>
          </Card>
        </Grid>

        {/* 预警/通知 */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>预警通知</Typography>
                <Button size="small" onClick={() => navigate('/alerts')}>查看全部</Button>
              </Box>
              <Divider sx={{ mb: 1 }} />
              {overduePlans.length === 0 && overspentBudgets.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>暂无预警</Typography>
              ) : (
                <>
                  {overduePlans.slice(0, 5).map(p => (
                    <AlertItem key={p.id} alert={{
                      type: '计划延期', message: `【延期】${p.name}`, created_at: p.end_date
                    }} />
                  ))}
                  {overspentBudgets.slice(0, 3).map(b => (
                    <AlertItem key={b.id} alert={{
                      type: '预算超支', message: `【超支】${b.name} 已用${formatCurrency(b.used_amount)}`, created_at: b.updated_at
                    }} />
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* 目标进度概览 */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>目标进度概览</Typography>
                <Button size="small" onClick={() => navigate('/goals')}>查看全部</Button>
              </Box>
              <Divider sx={{ mb: 1 }} />
              <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">综合完成率</Typography>
                <Typography variant="body2" fontWeight={600}>{avgProgress}%</Typography>
              </Box>
              {goals.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>暂无目标</Typography>}
              {goals.slice(0, 5).map(g => (
                <Box key={g.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5 }}>
                  <Typography variant="body2" sx={{ flex: 1 }} noWrap>{g.name}</Typography>
                  <StatusBadge status={g.status} size="small" />
                  <Typography variant="body2" color={g.progress < 100 ? 'warning.main' : 'success.main'} sx={{ fontWeight: 600, minWidth: 40, textAlign: 'right' }}>
                    {g.progress}%
                  </Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>

        {/* 预算使用概览 */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>预算使用概览</Typography>
                <Button size="small" onClick={() => navigate('/budgets')}>查看全部</Button>
              </Box>
              <Divider sx={{ mb: 1 }} />
              {budgets.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>暂无预算</Typography>}
              {budgets.slice(0, 5).map(b => {
                const usageRate = b.total_amount > 0 ? Math.round((b.used_amount / b.total_amount) * 100) : 0;
                return (
                  <Box key={b.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5 }}>
                    <Typography variant="body2" sx={{ flex: 1 }} noWrap>{b.name}</Typography>
                    <Chip label={b.budget_type} size="small" variant="outlined" />
                    <Typography variant="caption" color="text.secondary">
                      {formatCurrency(b.used_amount)}/{formatCurrency(b.total_amount)}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, minWidth: 36, textAlign: 'right', color: usageRate > 80 ? 'error.main' : usageRate > 50 ? 'warning.main' : 'success.main' }}>
                      {usageRate}%
                    </Typography>
                  </Box>
                );
              })}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
