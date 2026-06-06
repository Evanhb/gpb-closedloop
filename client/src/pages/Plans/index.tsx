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
  Slider,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Stop as TerminateIcon,
  PlayArrow as StartIcon,
  CheckCircle as CompleteIcon,
  Update as ProgressIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { usePlanStore } from '../../stores/planStore';
import { useGoalStore } from '../../stores/goalStore';
import { useAuthStore } from '../../stores/authStore';
import { canCreatePlan, canEditGoal } from '../../utils/permissions';
import { validatePlan } from '../../utils/validators';
import { formatPercent, formatDateOnly } from '../../utils/formatters';
import {
  PLAN_STATUS_OPTIONS,
  PLAN_PRIORITY_OPTIONS,
  PLAN_LEVEL_OPTIONS,
} from '../../utils/constants';
import DataTable, { Column } from '../../components/Common/DataTable';
import StatusBadge from '../../components/Common/StatusBadge';
import ConfirmDialog from '../../components/Common/ConfirmDialog';
import PageHeader from '../../components/Common/PageHeader';
import type { Plan, CreatePlanDTO, UpdatePlanDTO, PlanFilter } from '../../types';

/** 新建/编辑计划对话框 */
const PlanFormDialog: React.FC<{
  open: boolean;
  mode: 'create' | 'edit';
  plan?: Plan | null;
  goals: { id: string; name: string }[];
  onClose: () => void;
  onSubmit: (data: CreatePlanDTO | UpdatePlanDTO) => Promise<void>;
}> = ({ open, mode, plan, goals, onClose, onSubmit }) => {
  const [form, setForm] = useState({
    name: '',
    description: '',
    goal_id: '',
    owner_id: '',
    department_id: '',
    plan_level: '',
    priority: '',
    create_type: '自建',
    start_date: '',
    end_date: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [aiDecompose, setAiDecompose] = useState(false);

  useEffect(() => {
    if (open && mode === 'edit' && plan) {
      setForm({
        name: plan.name,
        description: plan.description || '',
        goal_id: plan.goal_id,
        owner_id: plan.owner_id,
        department_id: plan.department_id || '',
        plan_level: plan.plan_level,
        priority: plan.priority,
        create_type: plan.create_type || '自建',
        start_date: plan.start_date ? plan.start_date.substring(0, 10) : '',
        end_date: plan.end_date ? plan.end_date.substring(0, 10) : '',
      });
      setAiDecompose(plan.ai_generated || false);
    } else if (open && mode === 'create') {
      setForm({
        name: '', description: '', goal_id: '', owner_id: '', department_id: '',
        plan_level: '', priority: '', create_type: '自建', start_date: '', end_date: '',
      });
      setAiDecompose(false);
    }
    setErrors({});
  }, [open, mode, plan]);

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleSubmit = async () => {
    const validation = validatePlan(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setSubmitting(true);
    try {
      const payload: CreatePlanDTO = {
        ...form,
        assistant_ids: [],
      };
      if (mode === 'create') {
        await onSubmit(payload);
      } else {
        const updatePayload: UpdatePlanDTO = {
          name: form.name,
          description: form.description,
          goal_id: form.goal_id,
          owner_id: form.owner_id,
          department_id: form.department_id,
          plan_level: form.plan_level,
          priority: form.priority,
          start_date: form.start_date,
          end_date: form.end_date,
        };
        await onSubmit(updatePayload);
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
      <DialogTitle>{mode === 'create' ? '新建计划' : '编辑计划'}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
        <TextField
          label="计划名称"
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
          error={!!errors.name}
          helperText={errors.name}
          fullWidth
          required
        />
        <TextField
          label="描述"
          value={form.description}
          onChange={(e) => handleChange('description', e.target.value)}
          multiline
          rows={2}
          fullWidth
        />
        <FormControl fullWidth error={!!errors.goal_id} required>
          <InputLabel>关联目标</InputLabel>
          <Select value={form.goal_id} label="关联目标" onChange={(e) => handleChange('goal_id', e.target.value)}>
            <MenuItem value="">请选择</MenuItem>
            {goals.map((g) => (
              <MenuItem key={g.id} value={g.id}>{g.name}</MenuItem>
            ))}
          </Select>
          {errors.goal_id && <FormHelperText>{errors.goal_id}</FormHelperText>}
        </FormControl>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <FormControl fullWidth error={!!errors.plan_level} required>
            <InputLabel>计划层级</InputLabel>
            <Select value={form.plan_level} label="计划层级" onChange={(e) => handleChange('plan_level', e.target.value)}>
              {PLAN_LEVEL_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
            {errors.plan_level && <FormHelperText>{errors.plan_level}</FormHelperText>}
          </FormControl>
          <FormControl fullWidth error={!!errors.priority} required>
            <InputLabel>优先级</InputLabel>
            <Select value={form.priority} label="优先级" onChange={(e) => handleChange('priority', e.target.value)}>
              {PLAN_PRIORITY_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
            {errors.priority && <FormHelperText>{errors.priority}</FormHelperText>}
          </FormControl>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField
            label="开始日期"
            type="date"
            value={form.start_date}
            onChange={(e) => handleChange('start_date', e.target.value)}
            error={!!errors.start_date}
            helperText={errors.start_date}
            fullWidth
            required
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="结束日期"
            type="date"
            value={form.end_date}
            onChange={(e) => handleChange('end_date', e.target.value)}
            error={!!errors.end_date}
            helperText={errors.end_date}
            fullWidth
            required
            InputLabelProps={{ shrink: true }}
          />
        </Box>
        <TextField
          label="负责人ID"
          value={form.owner_id}
          onChange={(e) => handleChange('owner_id', e.target.value)}
          error={!!errors.owner_id}
          helperText={errors.owner_id}
          fullWidth
          required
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
        {mode === 'create' && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2">AI智能拆解</Typography>
            <Button
              variant={aiDecompose ? 'contained' : 'outlined'}
              size="small"
              onClick={() => setAiDecompose(!aiDecompose)}
            >
              {aiDecompose ? '已启用' : '未启用'}
            </Button>
          </Box>
        )}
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

/** 进度更新对话框 */
const ProgressDialog: React.FC<{
  open: boolean;
  currentProgress: number;
  onClose: () => void;
  onSubmit: (progress: number, remark: string) => Promise<void>;
}> = ({ open, currentProgress, onClose, onSubmit }) => {
  const [progress, setProgress] = useState(currentProgress);
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setProgress(currentProgress);
      setRemark('');
    }
  }, [open, currentProgress]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit(progress, remark);
      onClose();
    } catch {
      // error handled by store
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>更新进度</DialogTitle>
      <DialogContent sx={{ pt: '8px !important' }}>
        <Box sx={{ mb: 3, mt: 1 }}>
          <Typography variant="body2" gutterBottom>
            当前进度：{progress}%
          </Typography>
          <Slider
            value={progress}
            onChange={(_, val) => setProgress(val as number)}
            min={0}
            max={100}
            step={1}
            marks={[{ value: 0, label: '0%' }, { value: 50, label: '50%' }, { value: 100, label: '100%' }]}
            valueLabelDisplay="auto"
            valueLabelFormat={(v) => `${v}%`}
          />
        </Box>
        <TextField
          label="进度备注"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          multiline
          rows={3}
          fullWidth
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">取消</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={submitting}>
          {submitting ? '提交中...' : '确认更新'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

/** 计划管理主页面 */
const PlanManagement: React.FC = () => {
  const navigate = useNavigate();
  const { items, total, page, pageSize, loading, fetchItems, create, update, terminate } = usePlanStore();
  const { items: goals } = useGoalStore();
  const user = useAuthStore((s) => s.user);
  // 加载目标列表供下拉选择
  useEffect(() => {
    useGoalStore.getState().fetchItems({ pageSize: 100 });
  }, []);

  // 筛选状态
  const [filter, setFilter] = useState<PlanFilter>({});
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterOwnerId, setFilterOwnerId] = useState('');

  // 对话框状态
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editPlan, setEditPlan] = useState<Plan | null>(null);
  const [terminateConfirm, setTerminateConfirm] = useState<{ open: boolean; id: string }>({ open: false, id: '' });
  const [progressOpen, setProgressOpen] = useState(false);
  const [progressPlan, setProgressPlan] = useState<Plan | null>(null);

  // 消息提示
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false, message: '', severity: 'success',
  });

  const showSnackbar = (message: string, severity: 'success' | 'error' = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const goalOptions = goals.map((g) => ({ id: g.id, name: g.name }));

  const loadData = useCallback(async () => {
    await fetchItems({ ...filter, page, pageSize });
  }, [fetchItems, filter, page, pageSize]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 筛选处理
  const handleFilterApply = () => {
    const newFilter: PlanFilter = {};
    if (filterStatus) newFilter.status = filterStatus;
    if (filterPriority) newFilter.priority = filterPriority;
    if (filterOwnerId) newFilter.owner_id = filterOwnerId;
    setFilter(newFilter);
  };

  const handleFilterReset = () => {
    setFilterStatus('');
    setFilterPriority('');
    setFilterOwnerId('');
    setFilter({});
  };

  // 新建
  const handleCreate = () => {
    setFormMode('create');
    setEditPlan(null);
    setFormOpen(true);
  };

  // 编辑
  const handleEdit = (plan: Plan) => {
    setFormMode('edit');
    setEditPlan(plan);
    setFormOpen(true);
  };

  // 终止
  const handleTerminate = (id: string) => {
    setTerminateConfirm({ open: true, id });
  };

  const handleTerminateConfirm = async () => {
    try {
      await terminate(terminateConfirm.id);
      showSnackbar('计划已终止');
      loadData();
    } catch {
      showSnackbar('终止失败', 'error');
    }
    setTerminateConfirm({ open: false, id: '' });
  };

  // 进度更新
  const handleProgressOpen = (plan: Plan) => {
    setProgressPlan(plan);
    setProgressOpen(true);
  };

  const handleProgressSubmit = async (progress: number, _remark: string) => {
    if (!progressPlan) return;
    try {
      await update(progressPlan.id, { completion_rate: progress });
      showSnackbar('进度已更新');
      loadData();
    } catch {
      showSnackbar('更新进度失败', 'error');
    }
  };

  // 状态流转
  const handleStartExecution = async (plan: Plan) => {
    try {
      await update(plan.id, { completion_rate: 0 });
      showSnackbar('计划已开始执行');
      loadData();
    } catch {
      showSnackbar('操作失败', 'error');
    }
  };

  const handleComplete = async (plan: Plan) => {
    try {
      await update(plan.id, { completion_rate: 100 });
      showSnackbar('计划已完成');
      loadData();
    } catch {
      showSnackbar('操作失败', 'error');
    }
  };

  // 表单提交
  const handleFormSubmit = async (data: CreatePlanDTO | UpdatePlanDTO) => {
    if (formMode === 'create') {
      await create(data as CreatePlanDTO);
      showSnackbar('计划创建成功');
    } else if (editPlan) {
      await update(editPlan.id, data as UpdatePlanDTO);
      showSnackbar('计划更新成功');
    }
    loadData();
  };

  // 权限
  const userRole = user?.role || '';
  const showCreate = canCreatePlan(userRole);
  const canEditRow = (plan: Plan) => canEditGoal(userRole) && plan.status !== '已终止' && plan.status !== '已完成';
  const canTerminateRow = (plan: Plan) => canEditGoal(userRole) && plan.status !== '已终止' && plan.status !== '已完成';
  const canUpdateProgress = (plan: Plan) => plan.status === '进行中' || plan.status === '延期预警' || plan.status === '已逾期';

  // 表格列定义
  const columns: Column<Plan>[] = [
    {
      id: 'name',
      label: '计划名称',
      minWidth: 180,
      render: (row) => (
        <Typography
          variant="body2"
          sx={{ cursor: 'pointer', color: 'primary.main', '&:hover': { textDecoration: 'underline' } }}
          onClick={() => navigate(`/plans/${row.id}`)}
        >
          {row.name}
        </Typography>
      ),
    },
    {
      id: 'goal_id',
      label: '关联目标',
      width: 140,
      render: (row) => {
        const goal = goals.find((g) => g.id === row.goal_id);
        return goal ? goal.name : row.goal_id;
      },
    },
    {
      id: 'owner_id',
      label: '负责人',
      width: 90,
    },
    {
      id: 'priority',
      label: '优先级',
      width: 70,
      align: 'center',
      render: (row) => {
        return <StatusBadge status={row.priority} />;
      },
    },
    {
      id: 'status',
      label: '状态',
      width: 100,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      id: 'date_range',
      label: '起止日期',
      width: 180,
      render: (row) => `${formatDateOnly(row.start_date)} ~ ${formatDateOnly(row.end_date)}`,
    },
    {
      id: 'completion_rate',
      label: '进度',
      width: 140,
      render: (row) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <LinearProgress
            variant="determinate"
            value={row.completion_rate}
            sx={{ flex: 1, height: 8, borderRadius: 4 }}
            color={row.completion_rate >= 100 ? 'success' : row.completion_rate < 30 ? 'error' : 'primary'}
          />
          <Typography variant="caption" sx={{ minWidth: 36 }}>{formatPercent(row.completion_rate)}</Typography>
        </Box>
      ),
    },
    {
      id: 'actions',
      label: '操作',
      width: 200,
      align: 'center',
      render: (row) => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center', flexWrap: 'wrap' }}>
          {row.status === '未开始' && canEditRow(row) && (
            <Tooltip title="开始执行">
              <IconButton size="small" color="primary" onClick={() => handleStartExecution(row)}>
                <StartIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {canUpdateProgress(row) && (
            <Tooltip title="更新进度">
              <IconButton size="small" color="info" onClick={() => handleProgressOpen(row)}>
                <ProgressIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {(row.status === '进行中' || row.status === '延期预警') && canEditRow(row) && (
            <Tooltip title="完成">
              <IconButton size="small" color="success" onClick={() => handleComplete(row)}>
                <CompleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {canEditRow(row) && (
            <Tooltip title="编辑">
              <IconButton size="small" color="primary" onClick={() => handleEdit(row)}>
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {canTerminateRow(row) && (
            <Tooltip title="终止">
              <IconButton size="small" color="error" onClick={() => handleTerminate(row.id)}>
                <TerminateIcon fontSize="small" />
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
        title="计划管理"
        subtitle="管理月度/周度/日度工作计划，跟踪执行进度"
        action={
          showCreate ? (
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreate}>
              新建计划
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
            {PLAN_STATUS_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 100 }}>
          <InputLabel>优先级</InputLabel>
          <Select value={filterPriority} label="优先级" onChange={(e) => setFilterPriority(e.target.value)}>
            <MenuItem value="">全部</MenuItem>
            {PLAN_PRIORITY_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          size="small"
          label="负责人ID"
          value={filterOwnerId}
          onChange={(e) => setFilterOwnerId(e.target.value)}
          sx={{ minWidth: 120 }}
        />
        <Button variant="outlined" size="small" onClick={handleFilterApply}>筛选</Button>
        <Button variant="text" size="small" onClick={handleFilterReset}>重置</Button>
      </Box>

      {/* 数据表格 */}
      <DataTable<Plan>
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
      <PlanFormDialog
        open={formOpen}
        mode={formMode}
        plan={editPlan}
        goals={goalOptions}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      {/* 终止确认弹窗 */}
      <ConfirmDialog
        open={terminateConfirm.open}
        title="确认终止计划"
        message="终止后该计划将不再执行，确定要终止吗？"
        confirmText="确认终止"
        confirmColor="error"
        onConfirm={handleTerminateConfirm}
        onCancel={() => setTerminateConfirm({ open: false, id: '' })}
      />

      {/* 进度更新对话框 */}
      <ProgressDialog
        open={progressOpen}
        currentProgress={progressPlan?.completion_rate || 0}
        onClose={() => { setProgressOpen(false); setProgressPlan(null); }}
        onSubmit={handleProgressSubmit}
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

export default PlanManagement;
