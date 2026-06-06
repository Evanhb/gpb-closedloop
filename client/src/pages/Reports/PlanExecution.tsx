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
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';
import PageHeader from '../../components/Common/PageHeader';
import DataTable from '../../components/Common/DataTable';
import StatusBadge from '../../components/Common/StatusBadge';
import { planApi } from '../../api/plans';
import { formatPercent, formatDate } from '../../utils/formatters';
import { PLAN_STATUS_OPTIONS } from '../../utils/constants';
import type { Plan, PlanFilter } from '../../types';
import type { Column } from '../../components/Common/DataTable';

/** 计划执行报表 */
const PlanExecution: React.FC = () => {
  // 数据
  const [plans, setPlans] = useState<Plan[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  // 筛选
  const [filterStatus, setFilterStatus] = useState('');

  // 汇总统计
  const [stats, setStats] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    completionRate: 0,
    avgCompletion: 0,
  });

  // 按部门完成率
  const [deptStats, setDeptStats] = useState<{ name: string; total: number; completed: number; rate: number }[]>([]);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const filter: PlanFilter = { page, pageSize };
      if (filterStatus) filter.status = filterStatus;

      const res = await planApi.list(filter);
      setPlans(res.data.data.items);
      setTotal(res.data.data.total);

      // 全量统计
      const allRes = await planApi.list({ pageSize: 999 });
      const allPlans: Plan[] = allRes.data.data.items;
      const inProgress = allPlans.filter((p: Plan) => p.status === '进行中').length;
      const completed = allPlans.filter((p: Plan) => p.status === '已完成').length;
      const overdue = allPlans.filter((p: Plan) => p.status === '已逾期' || p.status === '延期预警').length;
      const totalCount = allPlans.length;
      const avgComp = totalCount > 0
        ? allPlans.reduce((sum: number, p: Plan) => sum + p.completion_rate, 0) / totalCount
        : 0;

      setStats({
        total: totalCount,
        inProgress,
        completed,
        overdue,
        completionRate: totalCount > 0 ? (completed / totalCount) * 100 : 0,
        avgCompletion: avgComp,
      });

      // 按部门统计（用 department_id）
      const deptMap: Record<string, { total: number; completed: number }> = {};
      allPlans.forEach((p: Plan) => {
        const deptId = p.department_id || '未知';
        if (!deptMap[deptId]) deptMap[deptId] = { total: 0, completed: 0 };
        deptMap[deptId].total += 1;
        if (p.status === '已完成') deptMap[deptId].completed += 1;
      });
      const deptList = Object.entries(deptMap).map(([name, data]) => ({
        name,
        total: data.total,
        completed: data.completed,
        rate: data.total > 0 ? (data.completed / data.total) * 100 : 0,
      }));
      setDeptStats(deptList);
    } catch (err) {
      console.error('获取计划数据失败', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filterStatus]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  // 表格列定义
  const columns: Column<Plan>[] = [
    { id: 'name', label: '计划名称', minWidth: 200 },
    {
      id: 'status',
      label: '状态',
      minWidth: 80,
      render: (row: Plan) => <StatusBadge status={row.status} />,
    },
    {
      id: 'priority',
      label: '优先级',
      minWidth: 70,
      render: (row: Plan) => row.priority,
    },
    {
      id: 'completion_rate',
      label: '完成率',
      minWidth: 120,
      render: (row: Plan) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <LinearProgress
            variant="determinate"
            value={Math.min(row.completion_rate, 100)}
            sx={{ flex: 1, height: 8, borderRadius: 4 }}
          />
          <Typography variant="body2" sx={{ minWidth: 40 }}>
            {formatPercent(row.completion_rate)}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'plan_level',
      label: '层级',
      minWidth: 70,
      render: (row: Plan) => row.plan_level,
    },
    {
      id: 'start_date',
      label: '开始日期',
      minWidth: 110,
      render: (row: Plan) => formatDate(row.start_date),
    },
    {
      id: 'end_date',
      label: '截止日期',
      minWidth: 110,
      render: (row: Plan) => formatDate(row.end_date),
    },
  ];

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader title="计划执行报表" subtitle="计划完成情况、逾期统计与部门分析" />

      {/* 筛选条件 */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>计划状态</InputLabel>
          <Select
            value={filterStatus}
            label="计划状态"
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">全部状态</MenuItem>
            {PLAN_STATUS_OPTIONS.map((opt) => (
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
              <AssignmentIcon color="primary" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">计划总数</Typography>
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
                <Typography variant="body2" color="text.secondary">已完成</Typography>
                <Typography variant="h5" sx={{ fontWeight: 600, color: '#4caf50' }}>{stats.completed}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <ScheduleIcon color="warning" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">执行中</Typography>
                <Typography variant="h5" sx={{ fontWeight: 600, color: '#2196f3' }}>{stats.inProgress}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <ErrorIcon color="error" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">逾期</Typography>
                <Typography variant="h5" sx={{ fontWeight: 600, color: '#f44336' }}>{stats.overdue}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 部门完成率 */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>按部门完成率</Typography>
          {deptStats.length === 0 ? (
            <Typography variant="body2" color="text.secondary">暂无数据</Typography>
          ) : (
            deptStats.map((dept) => (
              <Box key={dept.name} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="body2" sx={{ minWidth: 80 }}>{dept.name}</Typography>
                <LinearProgress
                  variant="determinate"
                  value={dept.rate}
                  sx={{ flex: 1, height: 10, borderRadius: 5 }}
                />
                <Typography variant="body2" sx={{ minWidth: 60, textAlign: 'right' }}>
                  {formatPercent(dept.rate)} ({dept.completed}/{dept.total})
                </Typography>
              </Box>
            ))
          )}
        </CardContent>
      </Card>

      {/* 计划列表 */}
      <DataTable<Plan>
        columns={columns}
        rows={plans}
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

export default PlanExecution;
