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
  TextField,
} from '@mui/material';
import {
  Receipt as ReceiptIcon,
  TrendingUp as TrendingUpIcon,
  Category as CategoryIcon,
  DateRange as DateIcon,
} from '@mui/icons-material';
import PageHeader from '../../components/Common/PageHeader';
import DataTable from '../../components/Common/DataTable';
import { consumptionApi } from '../../api/consumptions';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { CONSUMPTION_TYPE_OPTIONS } from '../../utils/constants';
import type { BudgetConsumption, ConsumptionFilter } from '../../types/budget';
import type { Column } from '../../components/Common/DataTable';

/** 消耗明细报表 */
const ConsumptionDetail: React.FC = () => {
  // 数据
  const [consumptions, setConsumptions] = useState<BudgetConsumption[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  // 筛选
  const [filterType, setFilterType] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // 汇总统计
  const [stats, setStats] = useState({
    totalAmount: 0,
    count: 0,
    avgAmount: 0,
    maxAmount: 0,
  });

  // 按类型汇总
  const [typeSummary, setTypeSummary] = useState<{ type: string; amount: number; count: number }[]>([]);

  // 按月汇总
  const [monthlySummary, setMonthlySummary] = useState<{ month: string; amount: number; count: number }[]>([]);

  const fetchConsumptions = useCallback(async () => {
    setLoading(true);
    try {
      const filter: ConsumptionFilter = { page, pageSize };
      if (filterType) filter.consumption_type = filterType;

      const res = await consumptionApi.list(filter);
      setConsumptions(res.data.data.items);
      setTotal(res.data.data.total);

      // 全量统计
      const allRes = await consumptionApi.list({ pageSize: 999 } as ConsumptionFilter);
      const allItems: BudgetConsumption[] = allRes.data.data.items;
      const totalAmt = allItems.reduce((sum: number, c: BudgetConsumption) => sum + c.amount, 0);
      const maxAmt = allItems.length > 0 ? Math.max(...allItems.map((c: BudgetConsumption) => c.amount)) : 0;

      setStats({
        totalAmount: totalAmt,
        count: allItems.length,
        avgAmount: allItems.length > 0 ? totalAmt / allItems.length : 0,
        maxAmount: maxAmt,
      });

      // 按类型汇总
      const tMap: Record<string, { amount: number; count: number }> = {};
      allItems.forEach((c: BudgetConsumption) => {
        const ct = c.consumption_type || '其他';
        if (!tMap[ct]) tMap[ct] = { amount: 0, count: 0 };
        tMap[ct].amount += c.amount;
        tMap[ct].count += 1;
      });
      setTypeSummary(Object.entries(tMap).map(([type, data]) => ({ type, ...data })));

      // 按月汇总
      const mMap: Record<string, { amount: number; count: number }> = {};
      allItems.forEach((c: BudgetConsumption) => {
        const month = c.consumed_at ? c.consumed_at.substring(0, 7) : '未知';
        if (!mMap[month]) mMap[month] = { amount: 0, count: 0 };
        mMap[month].amount += c.amount;
        mMap[month].count += 1;
      });
      const monthList = Object.entries(mMap)
        .map(([month, data]) => ({ month, ...data }))
        .sort((a, b) => a.month.localeCompare(b.month));
      setMonthlySummary(monthList);
    } catch (err) {
      console.error('获取消耗数据失败', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filterType]);

  useEffect(() => {
    fetchConsumptions();
  }, [fetchConsumptions]);

  // 表格列定义
  const columns: Column<BudgetConsumption>[] = [
    {
      id: 'consumption_type',
      label: '类型',
      minWidth: 80,
      render: (row: BudgetConsumption) => row.consumption_type,
    },
    {
      id: 'amount',
      label: '金额',
      minWidth: 120,
      align: 'right',
      render: (row: BudgetConsumption) => formatCurrency(row.amount),
    },
    {
      id: 'description',
      label: '描述',
      minWidth: 200,
      render: (row: BudgetConsumption) => (
        <Box sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {row.description || '-'}
        </Box>
      ),
    },
    {
      id: 'operator_name',
      label: '申请人',
      minWidth: 100,
      render: (row: BudgetConsumption) => row.operator_name || '-',
    },
    {
      id: 'consumed_at',
      label: '消耗日期',
      minWidth: 130,
      render: (row: BudgetConsumption) => formatDate(row.consumed_at),
    },
    {
      id: 'created_at',
      label: '创建时间',
      minWidth: 140,
      render: (row: BudgetConsumption) => formatDate(row.created_at),
    },
  ];

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader title="消耗明细报表" subtitle="预算消耗明细、按类型/时间汇总" />

      {/* 筛选条件 */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>消耗类型</InputLabel>
          <Select
            value={filterType}
            label="消耗类型"
            onChange={(e) => {
              setFilterType(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">全部类型</MenuItem>
            {CONSUMPTION_TYPE_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          label="开始日期"
          type="date"
          value={filterStartDate}
          onChange={(e) => setFilterStartDate(e.target.value)}
          size="small"
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          label="结束日期"
          type="date"
          value={filterEndDate}
          onChange={(e) => setFilterEndDate(e.target.value)}
          size="small"
          InputLabelProps={{ shrink: true }}
        />
      </Box>

      {/* 汇总统计卡片 */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <ReceiptIcon color="primary" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">消耗总额</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>{formatCurrency(stats.totalAmount)}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <TrendingUpIcon color="success" sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="body2" color="text.secondary">消耗笔数</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>{stats.count}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <CategoryIcon sx={{ fontSize: 40, color: '#ff9800' }} />
              <Box>
                <Typography variant="body2" color="text.secondary">平均金额</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>{formatCurrency(stats.avgAmount)}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card variant="outlined">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2, '&:last-child': { pb: 2 } }}>
              <DateIcon sx={{ fontSize: 40, color: '#9c27b0' }} />
              <Box>
                <Typography variant="body2" color="text.secondary">最大单笔</Typography>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>{formatCurrency(stats.maxAmount)}</Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 按类型 + 按月汇总 */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>按消耗类型汇总</Typography>
              {typeSummary.length === 0 ? (
                <Typography variant="body2" color="text.secondary">暂无数据</Typography>
              ) : (
                typeSummary.map((item) => (
                  <Box key={item.type} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Typography variant="body2" sx={{ minWidth: 60 }}>{item.type}</Typography>
                    <Box sx={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: '#e0e0e0', position: 'relative' }}>
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          height: '100%',
                          borderRadius: 5,
                          backgroundColor: '#1976d2',
                          width: `${stats.totalAmount > 0 ? (item.amount / stats.totalAmount) * 100 : 0}%`,
                        }}
                      />
                    </Box>
                    <Typography variant="body2" sx={{ minWidth: 100, textAlign: 'right' }}>
                      {formatCurrency(item.amount)} ({item.count}笔)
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
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>按月消耗汇总</Typography>
              {monthlySummary.length === 0 ? (
                <Typography variant="body2" color="text.secondary">暂无数据</Typography>
              ) : (
                monthlySummary.map((item) => (
                  <Box key={item.month} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Typography variant="body2" sx={{ minWidth: 70 }}>{item.month}</Typography>
                    <Box sx={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: '#e0e0e0', position: 'relative' }}>
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          height: '100%',
                          borderRadius: 5,
                          backgroundColor: '#4caf50',
                          width: `${stats.totalAmount > 0 ? (item.amount / stats.totalAmount) * 100 : 0}%`,
                        }}
                      />
                    </Box>
                    <Typography variant="body2" sx={{ minWidth: 100, textAlign: 'right' }}>
                      {formatCurrency(item.amount)} ({item.count}笔)
                    </Typography>
                  </Box>
                ))
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* 消耗记录列表 */}
      <DataTable<BudgetConsumption>
        columns={columns}
        rows={consumptions}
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

export default ConsumptionDetail;
