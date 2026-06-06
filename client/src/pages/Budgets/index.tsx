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
  LinearProgress,
  IconButton,
  Tooltip,
  Stack,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Visibility as ViewIcon, AcUnit as FreezeIcon, Whatshot as UnfreezeIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../../components/Common/DataTable';
import StatusBadge from '../../components/Common/StatusBadge';
import ConfirmDialog from '../../components/Common/ConfirmDialog';
import PageHeader from '../../components/Common/PageHeader';
import { useBudgetStore } from '../../stores/budgetStore';
import { useGoalStore } from '../../stores/goalStore';
import { useAuthStore } from '../../stores/authStore';
import { usePermission } from '../../hooks/usePermission';
import { canCreateBudget, canFreezeBudget } from '../../utils/permissions';
import { validateBudget } from '../../utils/validators';
import { formatCurrency, formatPercent } from '../../utils/formatters';
import {
  BUDGET_TYPE_OPTIONS,
  BUDGET_STATUS_OPTIONS,
} from '../../utils/constants';
import type { Budget, CreateBudgetDTO, UpdateBudgetDTO, BudgetFilter } from '../../types';

/** 预算管理页面 */
const BudgetManagement: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    total,
    page,
    pageSize,
    loading,
    fetchItems,
    create,
    update,
    freeze,
    unfreeze,
  } = useBudgetStore();
  const { items: goals, fetchItems: fetchGoals } = useGoalStore();
  const user = useAuthStore((s) => s.user);
  const { canEdit } = usePermission();

  // 筛选状态
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('');

  // 对话框状态
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ id: string; action: 'freeze' | 'unfreeze' }>({ id: '', action: 'freeze' });

  // 表单状态
  const [formData, setFormData] = useState<{
    name: string;
    goal_id: string;
    department_id: string;
    budget_type: string;
    total_amount: string;
    start_date: string;
    end_date: string;
  }>({
    name: '',
    goal_id: '',
    department_id: '',
    budget_type: '',
    total_amount: '',
    start_date: '',
    end_date: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // 加载列表
  const loadList = useCallback(() => {
    const filter: BudgetFilter = {
      page,
      pageSize,
    };
    if (filterStatus) filter.status = filterStatus;
    if (filterType) filter.budget_type = filterType;
    fetchItems(filter);
  }, [page, pageSize, filterStatus, filterType, fetchItems]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  // 加载目标列表（用于下拉选择）
  useEffect(() => {
    fetchGoals({ pageSize: 200 });
  }, [fetchGoals]);

  // 目标ID到名称的映射
  const goalMap = useMemo(() => {
    const map: Record<string, string> = {};
    goals.forEach((g) => {
      map[g.id] = g.name;
    });
    return map;
  }, [goals]);

  // 重置表单
  const resetForm = () => {
    setFormData({
      name: '',
      goal_id: '',
      department_id: user?.department_id || '',
      budget_type: '',
      total_amount: '',
      start_date: '',
      end_date: '',
    });
    setFormErrors({});
  };

  // 打开新建对话框
  const handleOpenCreate = () => {
    resetForm();
    setCreateOpen(true);
  };

  // 打开编辑对话框
  const handleOpenEdit = (budget: Budget) => {
    setEditingBudget(budget);
    setFormData({
      name: budget.name,
      goal_id: budget.goal_id,
      department_id: budget.department_id,
      budget_type: budget.budget_type,
      total_amount: String(budget.total_amount),
      start_date: budget.start_date ? budget.start_date.split('T')[0] : '',
      end_date: budget.end_date ? budget.end_date.split('T')[0] : '',
    });
    setFormErrors({});
    setEditOpen(true);
  };

  // 提交新建
  const handleSubmitCreate = async () => {
    const data = {
      name: formData.name,
      goal_id: formData.goal_id,
      department_id: formData.department_id,
      budget_type: formData.budget_type,
      total_amount: Number(formData.total_amount),
      start_date: formData.start_date,
      end_date: formData.end_date,
    };
    const validation = validateBudget(data);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }
    try {
      await create(data as CreateBudgetDTO);
      setCreateOpen(false);
      resetForm();
      loadList();
    } catch {
      // store 已设置 error
    }
  };

  // 提交编辑
  const handleSubmitEdit = async () => {
    if (!editingBudget) return;
    const data: UpdateBudgetDTO = {
      name: formData.name,
      total_amount: Number(formData.total_amount),
      start_date: formData.start_date,
      end_date: formData.end_date,
    };
    const validation = validateBudget({
      name: formData.name,
      total_amount: Number(formData.total_amount),
      start_date: formData.start_date,
      end_date: formData.end_date,
      goal_id: formData.goal_id,
      department_id: formData.department_id,
      budget_type: formData.budget_type,
    });
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }
    try {
      await update(editingBudget.id, data);
      setEditOpen(false);
      setEditingBudget(null);
      resetForm();
      loadList();
    } catch {
      // store 已设置 error
    }
  };

  // 冻结/解冻
  const handleFreezeConfirm = async () => {
    try {
      if (confirmAction.action === 'freeze') {
        await freeze(confirmAction.id);
      } else {
        await unfreeze(confirmAction.id);
      }
      setConfirmOpen(false);
      loadList();
    } catch {
      // store 已设置 error
    }
  };

  // 表格列定义
  const columns: Column<Budget>[] = useMemo(
    () => [
      {
        id: 'name',
        label: '预算名称',
        minWidth: 160,
        render: (row) => (
          <Button
            variant="text"
            size="small"
            onClick={() => navigate(`/budgets/${row.id}`)}
            sx={{ textTransform: 'none', justifyContent: 'flex-start' }}
          >
            {row.name}
          </Button>
        ),
      },
      {
        id: 'goal_id',
        label: '关联目标',
        minWidth: 140,
        render: (row) => goalMap[row.goal_id] || row.goal_id,
      },
      {
        id: 'budget_type',
        label: '类型',
        width: 80,
        render: (row) => row.budget_type,
      },
      {
        id: 'total_amount',
        label: '总额',
        width: 130,
        align: 'right',
        render: (row) => formatCurrency(row.total_amount),
      },
      {
        id: 'used_amount',
        label: '已用',
        width: 130,
        align: 'right',
        render: (row) => formatCurrency(row.used_amount),
      },
      {
        id: 'remaining_amount',
        label: '剩余',
        width: 130,
        align: 'right',
        render: (row) => formatCurrency(row.remaining_amount),
      },
      {
        id: 'usage_rate',
        label: '使用率',
        width: 120,
        render: (row) => {
          const rate = row.usage_rate ?? (row.total_amount > 0 ? (row.used_amount / row.total_amount) * 100 : 0);
          const clampedRate = Math.min(rate, 100);
          const color = rate >= 100 ? 'error' : rate >= 80 ? 'warning' : 'primary';
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <LinearProgress
                variant="determinate"
                value={clampedRate}
                color={color}
                sx={{ flex: 1, height: 8, borderRadius: 4 }}
              />
              <span style={{ fontSize: 12, minWidth: 45 }}>{formatPercent(rate)}</span>
            </Box>
          );
        },
      },
      {
        id: 'status',
        label: '状态',
        width: 100,
        render: (row) => <StatusBadge status={row.status} />,
      },
      {
        id: 'actions',
        label: '操作',
        width: 160,
        align: 'center',
        render: (row) => (
          <Stack direction="row" spacing={0.5} justifyContent="center">
            <Tooltip title="查看详情">
              <IconButton size="small" onClick={() => navigate(`/budgets/${row.id}`)}>
                <ViewIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            {canEdit() && row.status !== '已冻结' && (
              <Tooltip title="编辑">
                <IconButton size="small" onClick={() => handleOpenEdit(row)}>
                  <EditIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            {canFreezeBudget(user?.role || '') && (
              row.status === '已冻结' ? (
                <Tooltip title="解冻">
                  <IconButton
                    size="small"
                    color="warning"
                    onClick={() => {
                      setConfirmAction({ id: row.id, action: 'unfreeze' });
                      setConfirmOpen(true);
                    }}
                  >
                    <UnfreezeIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              ) : (
                <Tooltip title="冻结">
                  <IconButton
                    size="small"
                    color="info"
                    onClick={() => {
                      setConfirmAction({ id: row.id, action: 'freeze' });
                      setConfirmOpen(true);
                    }}
                  >
                    <FreezeIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )
            )}
          </Stack>
        ),
      },
    ],
    [navigate, goalMap, canEdit, user?.role],
  );

  return (
    <Box sx={{ position: 'relative' }}>
      <PageHeader
        title="预算管理"
        subtitle="管理预算额度、冻结与消耗"
        action={
          canCreateBudget(user?.role || '') ? (
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}>
              新建预算
            </Button>
          ) : undefined
        }
      />

      {/* 筛选栏 */}
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>状态</InputLabel>
          <Select
            value={filterStatus}
            label="状态"
            onChange={(e) => {
              setFilterStatus(e.target.value);
              useBudgetStore.setState({ page: 1 });
            }}
          >
            <MenuItem value="">全部</MenuItem>
            {BUDGET_STATUS_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>类型</InputLabel>
          <Select
            value={filterType}
            label="类型"
            onChange={(e) => {
              setFilterType(e.target.value);
              useBudgetStore.setState({ page: 1 });
            }}
          >
            <MenuItem value="">全部</MenuItem>
            {BUDGET_TYPE_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* 数据表格 */}
      <DataTable<Budget>
        columns={columns}
        rows={items}
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={(p) => useBudgetStore.setState({ page: p })}
        onPageSizeChange={(ps) => useBudgetStore.setState({ pageSize: ps, page: 1 })}
        loading={loading}
        rowKey="id"
      />

      {/* 新建预算对话框 */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>新建预算</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="预算名称"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              error={!!formErrors.name}
              helperText={formErrors.name}
              fullWidth
              size="small"
            />
            <FormControl size="small" fullWidth error={!!formErrors.goal_id}>
              <InputLabel>关联目标</InputLabel>
              <Select
                value={formData.goal_id}
                label="关联目标"
                onChange={(e) => setFormData({ ...formData, goal_id: e.target.value })}
              >
                <MenuItem value="">请选择</MenuItem>
                {goals.map((g) => (
                  <MenuItem key={g.id} value={g.id}>
                    {g.name}
                  </MenuItem>
                ))}
              </Select>
              {formErrors.goal_id && <FormHelperText>{formErrors.goal_id}</FormHelperText>}
            </FormControl>
            <FormControl size="small" fullWidth error={!!formErrors.budget_type}>
              <InputLabel>预算类型</InputLabel>
              <Select
                value={formData.budget_type}
                label="预算类型"
                onChange={(e) => setFormData({ ...formData, budget_type: e.target.value })}
              >
                <MenuItem value="">请选择</MenuItem>
                {BUDGET_TYPE_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Select>
              {formErrors.budget_type && <FormHelperText>{formErrors.budget_type}</FormHelperText>}
            </FormControl>
            <TextField
              label="总金额 (¥)"
              type="number"
              value={formData.total_amount}
              onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
              error={!!formErrors.total_amount}
              helperText={formErrors.total_amount}
              fullWidth
              size="small"
              inputProps={{ min: 0, step: '0.01' }}
            />
            <TextField
              label="生效日期"
              type="date"
              value={formData.start_date}
              onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
              error={!!formErrors.start_date}
              helperText={formErrors.start_date}
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="到期日期"
              type="date"
              value={formData.end_date}
              onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
              error={!!formErrors.end_date}
              helperText={formErrors.end_date}
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleSubmitCreate}>
            确认创建
          </Button>
        </DialogActions>
      </Dialog>

      {/* 编辑预算对话框 */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>编辑预算</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="预算名称"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              error={!!formErrors.name}
              helperText={formErrors.name}
              fullWidth
              size="small"
            />
            <FormControl size="small" fullWidth disabled>
              <InputLabel>关联目标</InputLabel>
              <Select value={formData.goal_id} label="关联目标">
                <MenuItem value={formData.goal_id}>{goalMap[formData.goal_id] || formData.goal_id}</MenuItem>
              </Select>
              <FormHelperText>关联目标不可修改</FormHelperText>
            </FormControl>
            <FormControl size="small" fullWidth disabled>
              <InputLabel>预算类型</InputLabel>
              <Select value={formData.budget_type} label="预算类型">
                <MenuItem value={formData.budget_type}>{formData.budget_type}</MenuItem>
              </Select>
              <FormHelperText>预算类型不可修改</FormHelperText>
            </FormControl>
            <TextField
              label="总金额 (¥)"
              type="number"
              value={formData.total_amount}
              onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
              error={!!formErrors.total_amount}
              helperText={formErrors.total_amount}
              fullWidth
              size="small"
              inputProps={{ min: 0, step: '0.01' }}
            />
            <TextField
              label="生效日期"
              type="date"
              value={formData.start_date}
              onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
              error={!!formErrors.start_date}
              helperText={formErrors.start_date}
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="到期日期"
              type="date"
              value={formData.end_date}
              onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
              error={!!formErrors.end_date}
              helperText={formErrors.end_date}
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleSubmitEdit}>
            保存修改
          </Button>
        </DialogActions>
      </Dialog>

      {/* 冻结/解冻确认对话框 */}
      <ConfirmDialog
        open={confirmOpen}
        title={confirmAction.action === 'freeze' ? '冻结预算' : '解冻预算'}
        message={
          confirmAction.action === 'freeze'
            ? '确定要冻结该预算吗？冻结后该预算下的所有消耗将被禁止。'
            : '确定要解冻该预算吗？解冻后将恢复预算的正常使用。'
        }
        confirmText={confirmAction.action === 'freeze' ? '确认冻结' : '确认解冻'}
        confirmColor={confirmAction.action === 'freeze' ? 'info' : 'warning'}
        onConfirm={handleFreezeConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </Box>
  );
};

export default BudgetManagement;
