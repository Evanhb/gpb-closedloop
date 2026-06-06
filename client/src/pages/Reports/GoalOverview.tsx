import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  LinearProgress,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import PageHeader from '../../components/Common/PageHeader';
import DataTable from '../../components/Common/DataTable';
import StatusBadge from '../../components/Common/StatusBadge';
import { goalApi } from '../../api/goals';
import { formatPercent, formatDate } from '../../utils/formatters';
import { GOAL_STATUS_OPTIONS, GOAL_TYPE_OPTIONS } from '../../utils/constants';
import type { Goal, GoalFilter } from '../../types';
import type { Column } from '../../components/Common/DataTable';

/** 目标概览报表 */
const GoalOverview: React.FC = () => {
  // 数据
  const [goals, setGoals] = useState<Goal[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  // 筛选
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');

  // 汇总统计
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    inProgress: 0,
    notMet: 0,
    completionRate: 0,
    avgProgress: 0,
  });

  // 按状态分布
  const [statusDist, setStatusDist] = useState<Record<string, number>>({});
  // 按类型分布
  const [typeDist, setTypeDist] = useState<Record<string, number>>({});

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    try {
      const filter: GoalFilter = { page, pageSize };
      if (filterStatus) filter.status = filterStatus;
      if (filterType) filter.goal_type = filterType;

      const res = await goalApi.list(filter);
      const items = res.data.data.items;
      setGoals(items);
      setTotal(res.data.data.total);

      // 计算汇总
      const allRes = await goalApi.list({ pageSize: 999 });
      const allGoals = allRes.data.data.items;
      const completedCount = allGoals.filter((g: Goal) => g.status === '已完成').length;
      const inProgressCount = allGoals.filter((g: Goal) => g.status === '进行中').length;
      const notMetCount = allGoals.filter((g: Goal) => g.status === '未达标').length;
      const totalGoals = allGoals.length;
      const avgProg = totalGoals > 0
        ? allGoals.reduce((sum: number, g: Goal) => sum + g.progress, 0) / totalGoals
        : 0;

      setStats({
        total: totalGoals,
        completed: completedCount,
        inProgress: inProgressCount,
        notMet: notMetCount,
        completionRate: totalGoals > 0 ? (completedCount / totalGoals) * 100 : 0,
        avgProgress: avgProg,
      });

      // 状态分布
      const sDist: Record<string, number> = {};
      allGoals.forEach((g: Goal) => {
        sDist[g.status] = (sDist[g.status] || 0) + 1;
      });
      setStatusDist(sDist);

      // 类型分布
      const tDist: Record<string, number> = {};
      allGoals.forEach((g: Goal) => {
        tDist[g.goal_type] = (tDist[g.goal_type] || 0) + 1;
      });
      setTypeDist(tDist);
    } catch (err) {
      console.error('获取目标数据失败', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filterStatus, filterType]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  // 表格列定义
  const columns: Column<Goal>[] = [
    { id: 'name', label: '目标名称', minWidth: 200 },
    {
      id: 'goal_type',
      label: '类型',
      minWidth: 80,
      render: (row: Goal) => row.goal_type,
    },
    {
      id: 'status',
      label: '状态',
      minWidth: 80,
      render: (row: Goal) => <StatusBadge status={row.status} />,
    },
    {
      id: 'progress',
      label: '进度',
      minWidth: 120,
      render: (row: Goal) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <LinearProgress
            variant="determinate"
            value={Math.min(row.progress, 100)}
            sx={{ flex: 1, height: 8, borderRadius: 4 }}
          />
          <Typography variant="body2" sx={{ minWidth: 40 }}>
            {formatPercent(row.progress)}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'period',
      label: '周期',
      minWidth: 80,
      render: (row: Goal) => row.period,
    },
    {
      id: 'created_at',
      label: '创建时间',
      minWidth: 140,
      render: (row: Goal) => formatDate(row.created_at),
    },
  ];

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader title="目标概览报表" subtitle="目标完成率、进度分布与状态分析" />

      {/* 筛选条件 */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>目标状态</InputLabel>
          <Select
            value={filterStatus}
            label="目标状态"
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">全部状态</MenuItem>
            {GOAL_STATUS_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>目标类型</InputLabel>
          <Select
            value={filterType}
            label="目标类型"
            onChange={(e) => {
              setFilterType(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">全部类型</MenuItem>
            {GOAL_TYPE_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* 汇总统计卡片 */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <TrendingUpIcon color="primary" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">目标总数</Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>{stats.total}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <CheckCircleIcon color="success" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">完成率</Typography>
                <Typography variant="h5" sx={{ fontWeight: 600, color: '#4caf50' }}>
                  {formatPercent(stats.completionRate)}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <WarningIcon color="warning" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">未达标</Typography>
                <Typography variant="h5" sx={{ fontWeight: 600, color: '#f44336' }}>{stats.notMet}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <CancelIcon sx={{ fontSize: 40, color: '#9e9e9e' }} />
              <Box>
                <Typography variant="body2" color="text.secondary">平均进度</Typography>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>{formatPercent(stats.avgProgress)}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 状态分布 + 类型分布 */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>按状态分布</Typography>
              {Object.entries(statusDist).map(([status, count]) => (
                <Box key={status} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <StatusBadge status={status} />
                  <LinearProgress
                    variant="determinate"
                    value={stats.total > 0 ? (count / stats.total) * 100 : 0}
                    sx={{ flex: 1, height: 10, borderRadius: 5 }}
                  />
                  <Typography variant="body2" sx={{ minWidth: 30, textAlign: 'right' }}>
                    {count}
                  </Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>按类型分布</Typography>
              {Object.entries(typeDist).map(([type, count]) => (
                <Box key={type} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="body2" sx={{ minWidth: 60 }}>{type}</Typography>
                  <LinearProgress
                    variant="determinate"
                    value={stats.total > 0 ? (count / stats.total) * 100 : 0}
                    sx={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: '#e0e0e0' }}
                  />
                  <Typography variant="body2" sx={{ minWidth: 30, textAlign: 'right' }}>
                    {count}
                  </Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 目标列表 */}
      <DataTable<Goal>
        columns={columns}
        rows={goals}
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        loading={loading}
        rowKey="id"
      />
    </Box>
  );
};

export default GoalOverview;
