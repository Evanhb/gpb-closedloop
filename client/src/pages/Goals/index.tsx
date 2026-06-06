import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
  IconButton,
  Tooltip,
  LinearProgress,
  Typography,
  Snackbar,
  Alert,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as VoidIcon, Assessment as ReviewIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useGoalStore } from '../../stores/goalStore';
import { useAuthStore } from '../../stores/authStore';
import { canCreateGoal, canEditGoal, canVoidGoal, canReview } from '../../utils/permissions';
import { validateGoal } from '../../utils/validators';
import { formatPercent } from '../../utils/formatters';
import {
  GOAL_STATUS_OPTIONS,
  GOAL_TYPE_OPTIONS,
  GOAL_PERIOD_OPTIONS,
} from '../../utils/constants';
import DataTable, { Column } from '../../components/Common/DataTable';
import StatusBadge from '../../components/Common/StatusBadge';
import ConfirmDialog from '../../components/Common/ConfirmDialog';
import PageHeader from '../../components/Common/PageHeader';
import type { Goal, CreateGoalDTO, UpdateGoalDTO, GoalFilter } from '../../types';

/** 新建/编辑目标对话框 */
const GoalFormDialog: React.FC<{
  open: boolean;
  mode: 'create' | 'edit';
  goal?: Goal | null;
  onClose: () => void;
  onSubmit: (data: CreateGoalDTO | UpdateGoalDTO) => Promise<void>;
}> = ({ open, mode, goal, onClose, onSubmit }) => {
  const [form, setForm] = useState({
    name: '',
    department_id: '',
    owner_id: '',
    period: '',
    metric: '',
    weight: 0,
    goal_type: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && mode === 'edit' && goal) {
      setForm({
        name: goal.name,
        department_id: goal.department_id,
        owner_id: goal.owner_id,
        period: goal.period,
        metric: goal.metric,
        weight: goal.weight,
        goal_type: goal.goal_type,
      });
    } else if (open && mode === 'create') {
      setForm({ name: '', department_id: '', owner_id: '', period: '', metric: '', weight: 0, goal_type: '' });
    }
    setErrors({});
  }, [open, mode, goal]);

  const handleChange = (field: string, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async () => {
    const validation = validateGoal(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'create') {
        await onSubmit(form as CreateGoalDTO);
      } else {
        await onSubmit(form as UpdateGoalDTO);
      }
      onClose();
    } catch {
      // error handled by store
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{mode === 'create' ? '新建目标' : '编辑目标'}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
        <TextField
          label="目标名称"
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
          error={!!errors.name}
          helperText={errors.name}
          fullWidth
          required
        />
        <FormControl fullWidth error={!!errors.goal_type} required>
          <InputLabel>目标类型</InputLabel>
          <Select value={form.goal_type} label="目标类型" onChange={(e) => handleChange('goal_type', e.target.value)}>
            {GOAL_TYPE_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </Select>
          {errors.goal_type && <FormHelperText>{errors.goal_type}</FormHelperText>}
        </FormControl>
        <FormControl fullWidth error={!!errors.period} required>
          <InputLabel>目标周期</InputLabel>
          <Select value={form.period} label="目标周期" onChange={(e) => handleChange('period', e.target.value)}>
            {GOAL_PERIOD_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </Select>
          {errors.period && <FormHelperText>{errors.period}</FormHelperText>}
        </FormControl>
        <TextField
          label="考核指标"
          value={form.metric}
          onChange={(e) => handleChange('metric', e.target.value)}
          error={!!errors.metric}
          helperText={errors.metric}
          fullWidth
          required
        />
        <TextField
          label="权重"
          type="number"
          value={form.weight}
          onChange={(e) => handleChange('weight', Number(e.target.value))}
          error={!!errors.weight}
          helperText={errors.weight}
          fullWidth
          required
          inputProps={{ min: 0, max: 100 }}
        />
        <TextField
          label="所属部门ID"
          value={form.department_id}
          onChange={(e) => handleChange('department_id', e.target.value)}
          error={!!errors.department_id}
          helperText={errors.department_id}
          fullWidth
          required
        />
        <TextField
          label="负责人ID"
          value={form.owner_id}
          onChange={(e) => handleChange('owner_id', e.target.value)}
          error={!!errors.owner_id}
          helperText={errors.owner_id}
          fullWidth
          required
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">取消</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={submitting}>
          {submitting ? '提交中...' : '确认'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

/** 复盘对话框 */
const ReviewDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onSubmit: () => Promise<void>;
}> = ({ open, onClose, onSubmit }) => {
  const [conclusion, setConclusion] = useState('');
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!conclusion.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit();
      setConclusion('');
      setRemark('');
      onClose();
    } catch {
      // error handled by store
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>目标复盘</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
        <TextField
          label="复盘结论"
          value={conclusion}
          onChange={(e) => setConclusion(e.target.value)}
          multiline
          rows={3}
          fullWidth
          required
        />
        <TextField
          label="备注"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          multiline
          rows={2}
          fullWidth
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">取消</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={submitting || !conclusion.trim()}>
          {submitting ? '提交中...' : '确认复盘'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

/** 目标管理主页面 */
const GoalManagement: React.FC = () => {
  const navigate = useNavigate();
  const { items, total, page, pageSize, loading, fetchItems, create, update, voidGoal, review } = useGoalStore();
  const user = useAuthStore((s) => s.user);

  // 筛选状态
  const [filter, setFilter] = useState<GoalFilter>({});
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterPeriod, setFilterPeriod] = useState('');

  // 对话框状态
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editGoal, setEditGoal] = useState<Goal | null>(null);
  const [voidConfirm, setVoidConfirm] = useState<{ open: boolean; id: string }>({ open: false, id: '' });
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewGoalId, setReviewGoalId] = useState('');

  // 消息提示
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });

  const showSnackbar = (message: string, severity: 'success' | 'error' = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const loadData = useCallback(async () => {
    await fetchItems({ ...filter, page, pageSize });
  }, [fetchItems, filter, page, pageSize]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 筛选处理
  const handleFilterApply = () => {
    const newFilter: GoalFilter = {};
    if (filterStatus) newFilter.status = filterStatus;
    if (filterType) newFilter.goal_type = filterType;
    if (filterPeriod) newFilter.period = filterPeriod;
    setFilter(newFilter);
  };

  const handleFilterReset = () => {
    setFilterStatus('');
    setFilterType('');
    setFilterPeriod('');
    setFilter({});
  };

  // 新建
  const handleCreate = () => {
    setFormMode('create');
    setEditGoal(null);
    setFormOpen(true);
  };

  // 编辑
  const handleEdit = (goal: Goal) => {
    setFormMode('edit');
    setEditGoal(goal);
    setFormOpen(true);
  };

  // 作废
  const handleVoid = (id: string) => {
    setVoidConfirm({ open: true, id });
  };

  const handleVoidConfirm = async () => {
    try {
      await voidGoal(voidConfirm.id);
      showSnackbar('目标已作废');
      loadData();
    } catch {
      showSnackbar('作废失败', 'error');
    }
    setVoidConfirm({ open: false, id: '' });
  };

  // 复盘
  const handleReview = (id: string) => {
    setReviewGoalId(id);
    setReviewOpen(true);
  };

  const handleReviewSubmit = async () => {
    try {
      await review(reviewGoalId);
      showSnackbar('复盘已提交');
      loadData();
    } catch {
      showSnackbar('复盘失败', 'error');
    }
  };

  // 表单提交
  const handleFormSubmit = async (data: CreateGoalDTO | UpdateGoalDTO) => {
    if (formMode === 'create') {
      await create(data as CreateGoalDTO);
      showSnackbar('目标创建成功');
    } else if (editGoal) {
      await update(editGoal.id, data as UpdateGoalDTO);
      showSnackbar('目标更新成功');
    }
    loadData();
  };

  // 权限
  const userRole = user?.role || '';
  const showCreate = canCreateGoal(userRole);
  const canEditRow = (goal: Goal) => canEditGoal(userRole) && goal.status !== '已作废' && goal.status !== '已完成';
  const canVoidRow = (goal: Goal) => canVoidGoal(userRole) && goal.status !== '已作废' && goal.status !== '已完成';
  const canReviewRow = (goal: Goal) => canReview(userRole) && (goal.status === '进行中' || goal.status === '未达标');

  // 表格列定义
  const columns: Column<Goal>[] = [
    {
      id: 'name',
      label: '目标名称',
      minWidth: 180,
      render: (row) => (
        <Typography
          variant="body2"
          sx={{ cursor: 'pointer', color: 'primary.main', '&:hover': { textDecoration: 'underline' } }}
          onClick={() => navigate(`/goals/${row.id}`)}
        >
          {row.name}
        </Typography>
      ),
    },
    {
      id: 'period',
      label: '周期',
      width: 80,
      render: (row) => row.period,
    },
    {
      id: 'goal_type',
      label: '类型',
      width: 90,
      render: (row) => row.goal_type,
    },
    {
      id: 'status',
      label: '状态',
      width: 100,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      id: 'progress',
      label: '进度',
      width: 140,
      render: (row) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <LinearProgress
            variant="determinate"
            value={row.progress}
            sx={{ flex: 1, height: 8, borderRadius: 4 }}
            color={row.progress >= 100 ? 'success' : row.progress < 30 ? 'error' : 'primary'}
          />
          <Typography variant="caption" sx={{ minWidth: 36 }}>{formatPercent(row.progress)}</Typography>
        </Box>
      ),
    },
    {
      id: 'owner_id',
      label: '创建人',
      width: 100,
      render: (row) => row.owner_id,
    },
    {
      id: 'actions',
      label: '操作',
      width: 160,
      align: 'center',
      render: (row) => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          {canEditRow(row) && (
            <Tooltip title="编辑">
              <IconButton size="small" color="primary" onClick={() => handleEdit(row)}>
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {canVoidRow(row) && (
            <Tooltip title="作废">
              <IconButton size="small" color="error" onClick={() => handleVoid(row.id)}>
                <VoidIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {canReviewRow(row) && (
            <Tooltip title="复盘">
              <IconButton size="small" color="info" onClick={() => handleReview(row.id)}>
                <ReviewIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      ),
    },
  ];

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader
        title="目标管理"
        subtitle="管理公司级、部门级及个人目标，跟踪进度与复盘"
        action={
          showCreate ? (
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreate}>
              新建目标
            </Button>
          ) : undefined
        }
      />

      {/* 筛选区域 */}
      <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>状态</InputLabel>
          <Select value={filterStatus} label="状态" onChange={(e) => setFilterStatus(e.target.value)}>
            <MenuItem value="">全部</MenuItem>
            {GOAL_STATUS_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>类型</InputLabel>
          <Select value={filterType} label="类型" onChange={(e) => setFilterType(e.target.value)}>
            <MenuItem value="">全部</MenuItem>
            {GOAL_TYPE_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>周期</InputLabel>
          <Select value={filterPeriod} label="周期" onChange={(e) => setFilterPeriod(e.target.value)}>
            <MenuItem value="">全部</MenuItem>
            {GOAL_PERIOD_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button variant="outlined" size="small" onClick={handleFilterApply}>筛选</Button>
        <Button variant="text" size="small" onClick={handleFilterReset}>重置</Button>
      </Box>

      {/* 数据表格 */}
      <DataTable<Goal>
        columns={columns}
        rows={items}
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={(p) => fetchItems({ ...filter, page: p, pageSize })}
        onPageSizeChange={(ps) => fetchItems({ ...filter, page: 1, pageSize: ps })}
        loading={loading}
        rowKey="id"
      />

      {/* 新建/编辑对话框 */}
      <GoalFormDialog
        open={formOpen}
        mode={formMode}
        goal={editGoal}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      {/* 作废确认弹窗 */}
      <ConfirmDialog
        open={voidConfirm.open}
        title="确认作废目标"
        message="作废后该目标将无法恢复，确定要作废吗？"
        confirmText="确认作废"
        confirmColor="error"
        onConfirm={handleVoidConfirm}
        onCancel={() => setVoidConfirm({ open: false, id: '' })}
      />

      {/* 复盘对话框 */}
      <ReviewDialog
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        onSubmit={handleReviewSubmit}
      />

      {/* 消息提示 */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((s) => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default GoalManagement;
