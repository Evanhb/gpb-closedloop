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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import {
  AccountBalance as BudgetIcon,
  TrendingUp as TrendingUpIcon,
  Warning as WarningIcon,
  AttachMoney as MoneyIcon,
} from '@mui/icons-material';
import PageHeader from '../../components/Common/PageHeader';
import DataTable from '../../components/Common/DataTable';
import StatusBadge from '../../components/Common/StatusBadge';
import { budgetApi } from '../../api/budgets';
import { formatCurrency, formatPercent } from '../../utils/formatters';
import { BUDGET_STATUS_OPTIONS, BUDGET_TYPE_OPTIONS } from '../../utils/constants';
import type { Budget, BudgetFilter } from '../../types';
import type { Column } from '../../components/Common/DataTable';

/** 预算使用报表 */
const BudgetUsage: React.FC = () => {
  // 数据
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  // 筛选
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');

  // 汇总统计
  const [stats, setStats] = useState({
    totalBudget: 0,
    totalUsed: 0,
    totalRemaining: 0,
    avgUsageRate: 0,
    overspentCount: 0,
    nearOverspentCount: 0,
  });

  // 按部门消耗排名
  const [deptRanking, setDeptRanking] = useState<{ name: string; used: number; total: number; rate: number }[]>([]);

  // 超预算预警列表
  const [overspentList, setOverspentList] = useState<Budget[]>([]);

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const filter: BudgetFilter = { page, pageSize };
      if (filterStatus) filter.status = filterStatus;
      if (filterType) filter.budget_type = filterType;

      const res = await budgetApi.list(filter);
      setBudgets(res.data.data.items);
      setTotal(res.data.data.total);

      // 全量统计
      const allRes = await budgetApi.list({ pageSize: 999 });
      const allBudgets: Budget[] = allRes.data.data.items;
      const totalBudgetAmount = allBudgets.reduce((sum: number, b: Budget) => sum + b.total_amount, 0);
      const totalUsedAmount = allBudgets.reduce((sum: number, b: Budget) => sum + b.used_amount, 0);
      const totalRemainingAmount = allBudgets.reduce((sum: number, b: Budget) => sum + b.remaining_amount, 0);
      const avgRate = allBudgets.length > 0
        ? allBudgets.reduce((sum: number, b: Budget) => sum + b.usage_rate, 0) / allBudgets.length
        : 0;
      const overspent = allBudgets.filter((b: Budget) => b.status === '已超支');
      const nearOverspent = allBudgets.filter((b: Budget) => b.status === '即将超支');

      setStats({
        totalBudget: totalBudgetAmount,
        totalUsed: totalUsedAmount,
        totalRemaining: totalRemainingAmount,
        avgUsageRate: avgRate,
        overspentCount: overspent.length,
        nearOverspentCount: nearOverspent.length,
      });

      setOverspentList([...overspent, ...nearOverspent]);

      // 按部门消耗排名
      const deptMap: Record<string, { used: number; total: number }> = {};
      allBudgets.forEach((b: Budget) => {
        const deptId = b.department_id || '未知';
        if (!deptMap[deptId]) deptMap[deptId] = { used: 0, total: 0 };
        deptMap[deptId].used += b.used_amount;
        deptMap[deptId].total += b.total_amount;
      });
      const ranked = Object.entries(deptMap)
        .map(([name, data]) => ({
          name,
          used: data.used,
          total: data.total,
          rate: data.total > 0 ? (data.used / data.total) * 100 : 0,
        }))
        .sort((a, b) => b.used - a.used);
      setDeptRanking(ranked);
    } catch (err) {
      console.error('获取预算数据失败', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filterStatus, filterType]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  // 表格列定义
  const columns: Column<Budget>[] = [
    { id: 'name', label: '预算名称', minWidth: 180 },
    {
      id: 'budget_type',
      label: '类型',
      minWidth: 70,
      render: (row: Budget) => row.budget_type,
    },
    {
      id: 'total_amount',
      label: '总额',
      minWidth: 110,
      align: 'right',
      render: (row: Budget) => formatCurrency(row.total_amount),
    },
    {
      id: 'used_amount',
      label: '已用',
      minWidth: 110,
      align: 'right',
      render: (row: Budget) => formatCurrency(row.used_amount),
    },
    {
      id: 'remaining_amount',
      label: '剩余',
      minWidth: 110,
      align: 'right',
      render: (row: Budget) => (
        <Typography
          variant="body2"
          sx={{ color: row.remaining_amount < 0 ? '#f44336' : 'inherit' }}
        >
          {formatCurrency(row.remaining_amount)}
        </Typography>
      ),
    },
    {
      id: 'usage_rate',
      label: '使用率',
      minWidth: 120,
      render: (row: Budget) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <LinearProgress
            variant="determinate"
            value={Math.min(row.usage_rate, 100)}
            sx={{
              flex: 1,
              height: 8,
              borderRadius: 4,
              backgroundColor: '#e0e0e0',
              '& .MuiLinearProgress-bar': {
                backgroundColor: row.usage_rate >= 100 ? '#f44336' : row.usage_rate >= 80 ? '#ff9800' : '#4caf50',
              },
            }}
          />
          <Typography variant="body2" sx={{ minWidth: 40 }}>
            {formatPercent(row.usage_rate)}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'status',
      label: '状态',
      minWidth: 90,
      render: (row: Budget) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader title="预算使用报表" subtitle="预算使用率、部门消耗排名与超支预警" />

      {/* 筛选条件 */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>预算状态</InputLabel>
          <Select
            value={filterStatus}
            label="预算状态"
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">全部状态</MenuItem>
            {BUDGET_STATUS_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>预算类型</InputLabel>
          <Select
            value={filterType}
            label="预算类型"
            onChange={(e) => {
              setFilterType(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">全部类型</MenuItem>
            {BUDGET_TYPE_OPTIONS.map((opt) => (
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
              <MoneyIcon color="primary" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">预算总额</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>{formatCurrency(stats.totalBudget)}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <TrendingUpIcon color="success" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">已使用</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>{formatCurrency(stats.totalUsed)}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <BudgetIcon sx={{ fontSize: 40, color: '#2196f3' }} />
              <Box>
                <Typography variant="body2" color="text.secondary">平均使用率</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>{formatPercent(stats.avgUsageRate)}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <WarningIcon color="error" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">超支/预警</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#f44336' }}>
                  {stats.overspentCount} / {stats.nearOverspentCount}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 按部门消耗排名 + 超预算预警 */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>按部门预算消耗排名</Typography>
              {deptRanking.length === 0 ? (
                <Typography variant="body2" color="text.secondary">暂无数据</Typography>
              ) : (
                deptRanking.map((dept, idx) => (
                  <Box key={dept.name} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Typography variant="body2" sx={{ minWidth: 24, fontWeight: 600 }}>{idx + 1}.</Typography>
                    <Typography variant="body2" sx={{ minWidth: 80 }}>{dept.name}</Typography>
                    <LinearProgress
                      variant="determinate"
                      value={dept.rate}
                      sx={{
                        flex: 1,
                        height: 10,
                        borderRadius: 5,
                        '& .MuiLinearProgress-bar': {
                          backgroundColor: dept.rate >= 100 ? '#f44336' : dept.rate >= 80 ? '#ff9800' : '#4caf50',
                        },
                      }}
                    />
                    <Typography variant="body2" sx={{ minWidth: 90, textAlign: 'right' }}>
                      {formatCurrency(dept.used)}
                    </Typography>
                  </Box>
                ))
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: '#f44336' }}>
                超预算预警列表
              </Typography>
              {overspentList.length === 0 ? (
                <Typography variant="body2" color="text.secondary">暂无超支预警</Typography>
              ) : (
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>预算名称</TableCell>
                        <TableCell align="right">使用率</TableCell>
                        <TableCell>状态</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {overspentList.map((b: Budget) => (
                        <TableRow key={b.id}>
                          <TableCell>{b.name}</TableCell>
                          <TableCell align="right">{formatPercent(b.usage_rate)}</TableCell>
                          <TableCell><StatusBadge status={b.status} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 预算列表 */}
      <DataTable<Budget>
        columns={columns}
        rows={budgets}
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

export default BudgetUsage;
