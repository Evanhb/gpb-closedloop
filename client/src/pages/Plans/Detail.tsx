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
import { ArrowBack as BackIcon, FiberManualRecord as DotIcon } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { usePlanStore } from '../../stores/planStore';
import { useGoalStore } from '../../stores/goalStore';
import { useBudgetStore } from '../../stores/budgetStore';
import { formatPercent, formatDate, formatDateOnly, formatCurrency } from '../../utils/formatters';
import StatusBadge from '../../components/Common/StatusBadge';
import LoadingOverlay from '../../components/Common/LoadingOverlay';
import type { Goal, Budget } from '../../types';

/** 进度时间线条目 */
interface TimelineEntry {
  label: string;
  time: string;
  color: 'primary' | 'success' | 'warning' | 'error';
}

/** 简单时间线组件（代替 @mui/lab Timeline） */
const SimpleTimeline: React.FC<{ entries: TimelineEntry[] }> = ({ entries }) => (
  <Box sx={{ pl: 1 }}>
    {entries.map((entry, idx) => (
      <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mr: 2 }}>
          <DotIcon color={entry.color} sx={{ fontSize: 16, mt: 0.5 }} />
          {idx < entries.length - 1 && (
            <Box sx={{ width: 2, flex: 1, bgcolor: 'divider', mt: 0.5, minHeight: 20 }} />
          )}
        </Box>
        <Box>
          <Typography variant="body2" fontWeight={600}>{entry.label}</Typography>
          <Typography variant="caption" color="text.secondary">{entry.time}</Typography>
        </Box>
      </Box>
    ))}
  </Box>
);

/** 计划详情页面 */
const PlanDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { current: plan, loading: planLoading, fetchById: fetchPlan, clearCurrent: clearPlan } = usePlanStore();
  const { items: goals, fetchItems: fetchGoals } = useGoalStore();
  const { items: budgets, fetchItems: fetchBudgets } = useBudgetStore();

  const [relatedGoal, setRelatedGoal] = useState<Goal | null>(null);
  const [relatedBudgets, setRelatedBudgets] = useState<Budget[]>([]);

  useEffect(() => {
    if (id) {
      fetchPlan(id);
    }
    // 加载目标和预算列表用于关联显示
    fetchGoals({ pageSize: 100 });
    fetchBudgets({ pageSize: 100 });
    return () => {
      clearPlan();
    };
  }, [id, fetchPlan, clearPlan, fetchGoals, fetchBudgets]);

  useEffect(() => {
    if (plan) {
      const goal = goals.find((g) => g.id === plan.goal_id);
      setRelatedGoal(goal || null);
      const planBudgets = budgets.filter((b) => b.goal_id === plan.goal_id);
      setRelatedBudgets(planBudgets);
    }
  }, [plan, goals, budgets]);

  if (planLoading && !plan) {
    return <LoadingOverlay open message="加载计划详情..." />;
  }

  if (!plan) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">计划不存在或已删除</Typography>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/plans')} sx={{ mt: 2 }}>
          返回列表
        </Button>
      </Box>
    );
  }

  /** 状态颜色映射 */
  const getProgressColor = (progress: number): 'success' | 'error' | 'primary' | 'warning' => {
    if (progress >= 100) return 'success';
    if (progress < 30) return 'error';
    if (progress < 60) return 'warning';
    return 'primary';
  };

  // 构建时间线条目
  const timelineEntries: TimelineEntry[] = [
    { label: '计划创建', time: formatDate(plan.created_at), color: 'primary' },
  ];
  if (plan.completion_rate > 0 && plan.completion_rate < 100) {
    timelineEntries.push({
      label: `进度更新至 ${formatPercent(plan.completion_rate)}`,
      time: formatDate(plan.updated_at),
      color: 'primary',
    });
  }
  if (plan.completion_rate >= 100) {
    timelineEntries.push({
      label: '计划完成',
      time: formatDate(plan.updated_at),
      color: 'success',
    });
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* 顶部操作栏 */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/plans')}>
          返回列表
        </Button>
      </Box>

      {/* 计划基本信息卡片 */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>{plan.name}</Typography>
              <Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center' }}>
                <StatusBadge status={plan.status} size="medium" />
                <Chip label={plan.plan_level} variant="outlined" size="small" />
                <Chip
                  label={`优先级：${plan.priority}`}
                  variant="outlined"
                  size="small"
                  color={plan.priority === '高' ? 'error' : plan.priority === '中' ? 'warning' : 'default'}
                />
                {plan.create_type && <Chip label={plan.create_type} variant="outlined" size="small" />}
              </Box>
            </Box>
          </Box>

          {plan.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              {plan.description}
            </Typography>
          )}

          {/* 进度条 */}
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" color="text.secondary">完成进度</Typography>
              <Typography variant="body2" fontWeight={600}>{formatPercent(plan.completion_rate)}</Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={plan.completion_rate}
              sx={{ height: 12, borderRadius: 6 }}
              color={getProgressColor(plan.completion_rate)}
            />
          </Box>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2 }}>
            <Box>
              <Typography variant="body2" color="text.secondary">负责人</Typography>
              <Typography variant="body1">{plan.owner_id}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">开始日期</Typography>
              <Typography variant="body1">{formatDateOnly(plan.start_date)}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">截止日期</Typography>
              <Typography variant="body1">{formatDateOnly(plan.end_date)}</Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">创建时间</Typography>
              <Typography variant="body1">{formatDate(plan.created_at)}</Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
        {/* 关联目标信息卡片 */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>关联目标</Typography>
            {relatedGoal ? (
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography
                    variant="body1"
                    fontWeight={600}
                    sx={{ cursor: 'pointer', color: 'primary.main', '&:hover': { textDecoration: 'underline' } }}
                    onClick={() => navigate(`/goals/${relatedGoal.id}`)}
                  >
                    {relatedGoal.name}
                  </Typography>
                  <StatusBadge status={relatedGoal.status} />
                </Box>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Typography variant="body2" color="text.secondary">类型：{relatedGoal.goal_type}</Typography>
                  <Typography variant="body2" color="text.secondary">周期：{relatedGoal.period}</Typography>
                  <Typography variant="body2" color="text.secondary">进度：{formatPercent(relatedGoal.progress)}</Typography>
                </Box>
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">未找到关联目标</Typography>
            )}
          </CardContent>
        </Card>

        {/* 关联预算信息卡片 */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>关联预算</Typography>
            {relatedBudgets.length > 0 ? (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>预算名称</TableCell>
                      <TableCell sx={{ fontWeight: 600 }} width={100}>类型</TableCell>
                      <TableCell sx={{ fontWeight: 600 }} width={120} align="right">总额</TableCell>
                      <TableCell sx={{ fontWeight: 600 }} width={80}>状态</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {relatedBudgets.map((budget) => (
                      <TableRow
                        key={budget.id}
                        hover
                        sx={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/budgets/${budget.id}`)}
                      >
                        <TableCell>
                          <Typography variant="body2" color="primary" sx={{ '&:hover': { textDecoration: 'underline' } }}>
                            {budget.name}
                          </Typography>
                        </TableCell>
                        <TableCell>{budget.budget_type}</TableCell>
                        <TableCell align="right">{formatCurrency(budget.total_amount)}</TableCell>
                        <TableCell><StatusBadge status={budget.status} /></TableCell>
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
      </Box>

      {/* 进度历史时间线 */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>进度记录</Typography>
          <SimpleTimeline entries={timelineEntries} />
        </CardContent>
      </Card>

      {/* AI拆解结果 */}
      {plan.ai_generated && (
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>AI拆解结果</Typography>
            <Typography variant="body2" color="text.secondary">
              AI拆解的子计划将在此展示
            </Typography>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default PlanDetail;
