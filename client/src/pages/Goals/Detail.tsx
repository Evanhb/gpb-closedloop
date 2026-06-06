import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  LinearProgress,
  Divider,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import { ArrowBack as BackIcon } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { useGoalStore } from '../../stores/goalStore';
import { formatPercent, formatDate, formatCurrency } from '../../utils/formatters';
import StatusBadge from '../../components/Common/StatusBadge';
import LoadingOverlay from '../../components/Common/LoadingOverlay';
import type { Goal, PlanSummary, BudgetSummary } from '../../types';

/** 目标详情页面 */
const GoalDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { current, loading, fetchById, clearCurrent } = useGoalStore();
  const [goal, setGoal] = useState<Goal | null>(null);

  useEffect(() => {
    if (id) {
      fetchById(id);
    }
    return () => {
      clearCurrent();
    };
  }, [id, fetchById, clearCurrent]);

  useEffect(() => {
    if (current) {
      setGoal(current);
    }
  }, [current]);

  if (loading && !goal) {
    return <LoadingOverlay open message="加载目标详情..." />;
  }

  if (!goal) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">目标不存在或已删除</Typography>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/goals')} sx={{ mt: 2 }}>
          返回列表
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* 顶部操作栏 */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/goals')}>
          返回列表
        </Button>
      </Box>

      {/* 目标基本信息卡片 */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>{goal.name}</Typography>
              <Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center' }}>
                <StatusBadge status={goal.status} size="medium" />
                <Chip label={goal.goal_type} variant="outlined" size="small" />
                <Chip label={goal.period} variant="outlined" size="small" />
              </Box>
            </Box>
            <Box sx={{ textAlign: 'right' }}>
              <Typography variant="body2" color="text.secondary">权重</Typography>
              <Typography variant="h6">{goal.weight}</Typography>
            </Box>
          </Box>

          {/* 进度条 */}
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" color="text.secondary">完成进度</Typography>
              <Typography variant="body2" fontWeight={600}>{formatPercent(goal.progress)}</Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={goal.progress}
              sx={{ height: 12, borderRadius: 6 }}
              color={goal.progress >= 100 ? 'success' : goal.progress < 30 ? 'error' : 'primary'}
            />
          </Box>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 }}>
            <Box>
              <Typography variant="body2" color="text.secondary">考核指标</Typography>
              <Typography variant="body1">{goal.metric}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">负责人ID</Typography>
              <Typography variant="body1">{goal.owner_id}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">创建时间</Typography>
              <Typography variant="body1">{formatDate(goal.created_at)}</Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* 关联计划列表 */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>关联计划</Typography>
          {goal.plans && goal.plans.length > 0 ? (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>计划名称</TableCell>
                    <TableCell sx={{ fontWeight: 600 }} width={100}>状态</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {goal.plans.map((plan: PlanSummary) => (
                    <TableRow
                      key={plan.id}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/plans/${plan.id}`)}
                    >
                      <TableCell>
                        <Typography variant="body2" color="primary" sx={{ '&:hover': { textDecoration: 'underline' } }}>
                          {plan.name}
                        </Typography>
                      </TableCell>
                      <TableCell><StatusBadge status={plan.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Typography variant="body2" color="text.secondary">暂无关联计划</Typography>
          )}
        </CardContent>
      </Card>

      {/* 关联预算信息 */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>关联预算</Typography>
          {goal.budgets && goal.budgets.length > 0 ? (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>预算名称</TableCell>
                    <TableCell sx={{ fontWeight: 600 }} width={100}>类型</TableCell>
                    <TableCell sx={{ fontWeight: 600 }} width={120} align="right">金额</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {goal.budgets.map((budget: BudgetSummary) => (
                    <TableRow key={budget.id}>
                      <TableCell>
                        <Typography
                          variant="body2"
                          color="primary"
                          sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                          onClick={() => navigate(`/budgets/${budget.id}`)}
                        >
                          {budget.name}
                        </Typography>
                      </TableCell>
                      <TableCell>{budget.budget_type}</TableCell>
                      <TableCell align="right">{formatCurrency(budget.amount)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Typography variant="body2" color="text.secondary">暂无关联预算</Typography>
          )}
        </CardContent>
      </Card>

      {/* 复盘历史 */}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>复盘历史</Typography>
          <Typography variant="body2" color="text.secondary">
            复盘记录将在目标复盘后显示
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default GoalDetail;
