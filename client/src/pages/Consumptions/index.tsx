import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import DataTable, { Column } from '../../components/Common/DataTable';
import StatusBadge from '../../components/Common/StatusBadge';
import PageHeader from '../../components/Common/PageHeader';
import { useBudgetStore } from '../../stores/budgetStore';
import { usePermission } from '../../hooks/usePermission';
import { validateConsumption } from '../../utils/validators';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { CONSUMPTION_TYPE_OPTIONS } from '../../utils/constants';
import type { BudgetConsumption, CreateConsumptionDTO, ConsumptionFilter } from '../../types';

/** 消耗记录页面 */
const ConsumptionRecords: React.FC = () => {
  const {
    consumptions,
    consumptionTotal,
    consumptionPage,
    consumptionPageSize,
    loading,
    fetchConsumptions,
    addConsumption,
    items: budgets,
    fetchItems: fetchBudgets,
  } = useBudgetStore();
  const { canEdit } = usePermission();

  // 筛选状态
  const [filterBudgetId, setFilterBudgetId] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterDateStart, setFilterDateStart] = useState<string>('');
  const [filterDateEnd, setFilterDateEnd] = useState<string>('');

  // 对话框状态
  const [createOpen, setCreateOpen] = useState(false);
  const [formData, setFormData] = useState<{
    budget_id: string;
    consumption_type: string;
    amount: string;
    description: string;
  }>({
    budget_id: '',
    consumption_type: '',
    amount: '',
    description: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // 加载列表
  const loadList = useCallback(() => {
    const filter: ConsumptionFilter = {
      page: consumptionPage,
      pageSize: consumptionPageSize,
    };
    if (filterBudgetId) filter.budget_id = filterBudgetId;
    if (filterType) filter.consumption_type = filterType;
    fetchConsumptions(filter);
  }, [consumptionPage, consumptionPageSize, filterBudgetId, filterType, fetchConsumptions]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  // 加载预算列表（用于下拉和名称映射）
  useEffect(() => {
    fetchBudgets({ pageSize: 200 });
  }, [fetchBudgets]);

  // 预算ID到名称的映射
  const budgetMap = useMemo(() => {
    const map: Record<string, string> = {};
    budgets.forEach((b) => {
      map[b.id] = b.name;
    });
    return map;
  }, [budgets]);

  // 重置表单
  const resetForm = () => {
    setFormData({
      budget_id: '',
      consumption_type: '',
      amount: '',
      description: '',
    });
    setFormErrors({});
  };

  // 打开新建对话框
  const handleOpenCreate = () => {
    resetForm();
    setCreateOpen(true);
  };

  // 提交新建
  const handleSubmitCreate = async () => {
    const data = {
      budget_id: formData.budget_id,
      consumption_type: formData.consumption_type,
      amount: Number(formData.amount),
      description: formData.description,
    };
    const validation = validateConsumption(data);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }
    try {
      await addConsumption(data as CreateConsumptionDTO);
      setCreateOpen(false);
      resetForm();
      loadList();
    } catch {
      // store 已设置 error
    }
  };

  // 表格列定义
  const columns: Column<BudgetConsumption>[] = useMemo(
    () => [
      {
        id: 'budget_id',
        label: '关联预算',
        minWidth: 160,
        render: (row) => budgetMap[row.budget_id] || row.budget_id,
      },
      {
        id: 'amount',
        label: '金额',
        width: 140,
        align: 'right',
        render: (row) => formatCurrency(row.amount),
      },
      {
        id: 'consumption_type',
        label: '类型',
        width: 100,
        render: (row) => {
          const opt = CONSUMPTION_TYPE_OPTIONS.find((o) => o.value === row.consumption_type);
          return opt?.label || row.consumption_type;
        },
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
      {
        id: 'status',
        label: '状态',
        width: 80,
        render: (row) => <StatusBadge status={row.consumption_type === '报销' ? '已提交' : '已录入'} />,
      },
    ],
    [budgetMap],
  );

  return (
    <Box sx={{ position: 'relative' }}>
      <PageHeader
        title="消耗记录"
        subtitle="查看预算消耗明细，录入报销、领料和工时"
        action={
          canEdit() ? (
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}>
              新建消耗
            </Button>
          ) : undefined
        }
      />

      {/* 筛选栏 */}
      <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>关联预算</InputLabel>
          <Select
            value={filterBudgetId}
            label="关联预算"
            onChange={(e) => {
              setFilterBudgetId(e.target.value);
              useBudgetStore.setState({ consumptionPage: 1 });
            }}
          >
            <MenuItem value="">全部</MenuItem>
            {budgets.map((b) => (
              <MenuItem key={b.id} value={b.id}>
                {b.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>消耗类型</InputLabel>
          <Select
            value={filterType}
            label="消耗类型"
            onChange={(e) => {
              setFilterType(e.target.value);
              useBudgetStore.setState({ consumptionPage: 1 });
            }}
          >
            <MenuItem value="">全部</MenuItem>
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
          size="small"
          value={filterDateStart}
          onChange={(e) => setFilterDateStart(e.target.value)}
          InputLabelProps={{ shrink: true }}
          sx={{ width: 160 }}
        />
        <TextField
          label="结束日期"
          type="date"
          size="small"
          value={filterDateEnd}
          onChange={(e) => setFilterDateEnd(e.target.value)}
          InputLabelProps={{ shrink: true }}
          sx={{ width: 160 }}
        />
      </Box>

      {/* 数据表格 */}
      <DataTable<BudgetConsumption>
        columns={columns}
        rows={consumptions}
        total={consumptionTotal}
        page={consumptionPage}
        pageSize={consumptionPageSize}
        onPageChange={(p) => useBudgetStore.setState({ consumptionPage: p })}
        onPageSizeChange={(ps) => useBudgetStore.setState({ consumptionPageSize: ps, consumptionPage: 1 })}
        loading={loading}
        rowKey="id"
      />

      {/* 新建消耗记录对话框 */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>新建消耗记录</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <FormControl size="small" fullWidth error={!!formErrors.budget_id}>
              <InputLabel>关联预算</InputLabel>
              <Select
                value={formData.budget_id}
                label="关联预算"
                onChange={(e) => setFormData({ ...formData, budget_id: e.target.value })}
              >
                <MenuItem value="">请选择</MenuItem>
                {budgets
                  .filter((b) => b.status !== '已冻结' && b.status !== '未启用')
                  .map((b) => (
                    <MenuItem key={b.id} value={b.id}>
                      {b.name}（剩余 {formatCurrency(b.remaining_amount)}）
                    </MenuItem>
                  ))}
              </Select>
              {formErrors.budget_id && <FormHelperText>{formErrors.budget_id}</FormHelperText>}
            </FormControl>
            <FormControl size="small" fullWidth error={!!formErrors.consumption_type}>
              <InputLabel>消耗类型</InputLabel>
              <Select
                value={formData.consumption_type}
                label="消耗类型"
                onChange={(e) => setFormData({ ...formData, consumption_type: e.target.value })}
              >
                <MenuItem value="">请选择</MenuItem>
                {CONSUMPTION_TYPE_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Select>
              {formErrors.consumption_type && <FormHelperText>{formErrors.consumption_type}</FormHelperText>}
            </FormControl>
            <TextField
              label="金额 (¥)"
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              error={!!formErrors.amount}
              helperText={formErrors.amount}
              fullWidth
              size="small"
              inputProps={{ min: 0, step: '0.01' }}
            />
            <TextField
              label="消耗说明"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              error={!!formErrors.description}
              helperText={formErrors.description}
              fullWidth
              size="small"
              multiline
              rows={3}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleSubmitCreate}>
            确认提交
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ConsumptionRecords;
