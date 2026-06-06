import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  LinearProgress,
  Grid,
  Divider,
  Chip,
} from '@mui/material';
import { ArrowBack as BackIcon, AcUnit as FreezeIcon, Whatshot as UnfreezeIcon } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../../components/Common/DataTable';
import StatusBadge from '../../components/Common/StatusBadge';
import ConfirmDialog from '../../components/Common/ConfirmDialog';
import LoadingOverlay from '../../components/Common/LoadingOverlay';
import { useBudgetStore } from '../../stores/budgetStore';
import { useGoalStore } from '../../stores/goalStore';
import { useAuthStore } from '../../stores/authStore';
import { canFreezeBudget } from '../../utils/permissions';
import { formatCurrency, formatPercent, formatDate, formatDateOnly } from '../../utils/formatters';
import { CONSUMPTION_TYPE_OPTIONS } from '../../utils/constants';
import type { BudgetConsumption } from '../../types';

/** 预算详情页面 */
const BudgetDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    current,
    consumptions,
    loading,
    consumptionTotal,
    consumptionPage,
    consumptionPageSize,
    fetchById,
    fetchConsumptions,
    freeze,
    unfreeze,
    clearCurrent,
  } = useBudgetStore();
  const { items: goals, fetchItems: fetchGoals } = useGoalStore();
  const user = useAuthStore((s) => s.user);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'freeze' | 'unfreeze'>('freeze');

  // 加载预算详情
  useEffect(() => {
    if (id) {
      fetchById(id);
      fetchConsumptions({ budget_id: id, page: 1, pageSize: 10 });
    }
    return () => {
      clearCurrent();
    };
  }, [id, fetchById, fetchConsumptions, clearCurrent]);

  // 加载目标列表（用于名称映射）
  useEffect(() => {
    fetchGoals({ pageSize: 200 });
  }, [fetchGoals]);

  // 目标名称映射
  const goalName = useMemo(() => {
    if (!current) return '';
    const goal = goals.find((g) => g.id === current.goal_id);
    return goal?.name || current.goal_id;
  }, [current, goals]);

  // 加载消耗记录分页
  const loadConsumptions = useCallback(
    (p: number, ps: number) => {
      if (id) {
        fetchConsumptions({ budget_id: id, page: p, pageSize: ps });
      }
    },
    [id, fetchConsumptions],
  );

  // 冻结/解冻
  const handleFreezeConfirm = async () => {
    if (!id) return;
    try {
      if (confirmAction === 'freeze') {
        await freeze(id);
      } else {
        await unfreeze(id);
      }
      setConfirmOpen(false);
      fetchById(id);
    } catch {
      // store 已设置 error
    }
  };

  // 使用率计算
  const usageRate = current
    ? current.total_amount > 0
      ? (current.used_amount / current.total_amount) * 100
      : 0
    : 0;

  // 消耗记录表格列
  const consumptionColumns: Column<BudgetConsumption>[] = useMemo(
    () => [
      {
        id: 'consumption_type',
        label: '消耗类型',
        width: 100,
        render: (row) => {
          const opt = CONSUMPTION_TYPE_OPTIONS.find((o) => o.value === row.consumption_type);
          return opt?.label || row.consumption_type;
        },
      },
      {
        id: 'amount',
        label: '金额',
        width: 130,
        align: 'right',
        render: (row) => formatCurrency(row.amount),
      },
      {
        id: 'description',
        label: '描述',
        minWidth: 200,
        render: (row) => row.description,
      },
      {
        id: 'operator_name',
        label: '申请人',
        width: 100,
        render: (row) => row.operator_name,
      },
      {
        id: 'consumed_at',
        label: '申请日期',
        width: 140,
        render: (row) => formatDate(row.consumed_at),
      },
    ],
    [],
  );

  if (!current && !loading) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant="h6" color="text.secondary">
          预算不存在或已被删除
        </Typography>
        <Button sx={{ mt: 2 }} onClick={() => navigate('/budgets')}>
          返回列表
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative' }}>
      <LoadingOverlay open={loading} />

      {/* 顶部操作栏 */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/budgets')}>
          返回列表
        </Button>
        {current && canFreezeBudget(user?.role || '') && (
          current.status === '已冻结' ? (
            <Button
              variant="outlined"
              color="warning"
              startIcon={<UnfreezeIcon />}
              onClick={() => {
                setConfirmAction('unfreeze');
                setConfirmOpen(true);
              }}
            >
              解冻预算
            </Button>
          ) : (
            <Button
              variant="outlined"
              color="info"
              startIcon={<FreezeIcon />}
              onClick={() => {
                setConfirmAction('freeze');
                setConfirmOpen(true);
              }}
            >
              冻结预算
            </Button>
          )
        )}
      </Box>

      {current && (
        <>
          {/* 预算基本信息卡片 */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    {current.name}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                    <StatusBadge status={current.status} />
                    <Chip label={current.budget_type} size="small" variant="outlined" />
                  </Box>
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="body2" color="text.secondary">关联目标</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500, mt: 0.5 }}>
                    {goalName}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="body2" color="text.secondary">生效日期</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500, mt: 0.5 }}>
                    {formatDateOnly(current.start_date)} ~ {formatDateOnly(current.end_date)}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="body2" color="text.secondary">冻结时间</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500, mt: 0.5 }}>
                    {current.frozen_at ? formatDate(current.frozen_at) : '-'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Typography variant="body2" color="text.secondary">创建时间</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500, mt: 0.5 }}>
                    {formatDate(current.created_at)}
                  </Typography>
                </Grid>
              </Grid>

              {/* 预算使用进度 */}
              <Box sx={{ mt: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    预算使用率
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {formatPercent(usageRate)}
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={Math.min(usageRate, 100)}
                  color={usageRate >= 100 ? 'error' : usageRate >= 80 ? 'warning' : 'primary'}
                  sx={{ height: 12, borderRadius: 6 }}
                />
                <Grid container spacing={2} sx={{ mt: 2 }}>
                  <Grid item xs={4}>
                    <Typography variant="body2" color="text.secondary">总额</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
                      {formatCurrency(current.total_amount)}
                    </Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="body2" color="text.secondary">已用</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 600, color: usageRate >= 80 ? 'warning.main' : 'text.primary' }}>
                      {formatCurrency(current.used_amount)}
                    </Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="body2" color="text.secondary">剩余</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 600, color: current.remaining_amount <= 0 ? 'error.main' : 'success.main' }}>
                      {formatCurrency(current.remaining_amount)}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            </CardContent>
          </Card>

          {/* 消耗记录列表 */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                消耗记录
              </Typography>
              <DataTable<BudgetConsumption>
                columns={consumptionColumns}
                rows={consumptions}
                total={consumptionTotal}
                page={consumptionPage}
                pageSize={consumptionPageSize}
                onPageChange={(p) => loadConsumptions(p, consumptionPageSize)}
                onPageSizeChange={(ps) => loadConsumptions(1, ps)}
                loading={loading}
                rowKey="id"
                emptyMessage="暂无消耗记录"
              />
            </CardContent>
          </Card>

          {/* 关联计划列表 */}
          {current.consumptions && current.consumptions.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  关联计划
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  关联计划信息通过目标关联查询
                </Typography>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* 冻结/解冻确认对话框 */}
      <ConfirmDialog
        open={confirmOpen}
        title={confirmAction === 'freeze' ? '冻结预算' : '解冻预算'}
        message={
          confirmAction === 'freeze'
            ? '确定要冻结该预算吗？冻结后该预算下的所有消耗将被禁止。'
            : '确定要解冻该预算吗？解冻后将恢复预算的正常使用。'
        }
        confirmText={confirmAction === 'freeze' ? '确认冻结' : '确认解冻'}
        confirmColor={confirmAction === 'freeze' ? 'info' : 'warning'}
        onConfirm={handleFreezeConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </Box>
  );
};

export default BudgetDetail;
