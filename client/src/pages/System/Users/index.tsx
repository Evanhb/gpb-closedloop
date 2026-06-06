import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  IconButton,
  Tooltip,
  Switch,
  FormControlLabel,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, VpnKey as VpnKeyIcon } from '@mui/icons-material';
import PageHeader from '../../../components/Common/PageHeader';
import DataTable from '../../../components/Common/DataTable';
import StatusBadge from '../../../components/Common/StatusBadge';
import ConfirmDialog from '../../../components/Common/ConfirmDialog';
import { userApi } from '../../../api/users';
import { departmentApi } from '../../../api/departments';
import { usePermission } from '../../../hooks/usePermission';
import { USER_ROLE_OPTIONS } from '../../../utils/constants';
import type { User, CreateUserDTO, UpdateUserDTO, Department } from '../../../types';
import type { Column } from '../../../components/Common/DataTable';

/** 用户管理页面 — 仅超级管理员可见 */
const UserManagement: React.FC = () => {
  const { canManageSystem } = usePermission();

  // 列表数据
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  // 部门选项
  const [departments, setDepartments] = useState<Department[]>([]);

  // 对话框状态
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [resetPwdOpen, setResetPwdOpen] = useState(false);
  const [toggleStatusOpen, setToggleStatusOpen] = useState(false);

  // 表单数据
  const [createForm, setCreateForm] = useState<CreateUserDTO>({
    name: '',
    email: '',
    password: '',
    role: '普通员工',
    department_id: '',
  });
  const [editForm, setEditForm] = useState<UpdateUserDTO & { id: string }>({
    id: '',
    name: '',
    email: '',
    role: '',
    department_id: '',
  });
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // 加载用户列表
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userApi.list({ page, pageSize });
      setUsers(res.data.data.items);
      setTotal(res.data.data.total);
    } catch (err) {
      console.error('获取用户列表失败', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  // 加载部门列表
  const fetchDepartments = useCallback(async () => {
    try {
      const res = await departmentApi.listAll();
      setDepartments(res.data.data);
    } catch (err) {
      console.error('获取部门列表失败', err);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  // 获取部门名称
  const getDeptName = (deptId: string): string => {
    const dept = departments.find((d) => d.id === deptId);
    return dept ? dept.name : '-';
  };

  // 创建用户
  const handleCreate = async () => {
    if (!createForm.name || !createForm.email || !createForm.password || !createForm.department_id) {
      return;
    }
    try {
      await userApi.create(createForm);
      setCreateOpen(false);
      setCreateForm({ name: '', email: '', password: '', role: '普通员工', department_id: '' });
      fetchUsers();
    } catch (err) {
      console.error('创建用户失败', err);
    }
  };

  // 编辑用户
  const handleEdit = async () => {
    if (!editForm.id) return;
    try {
      const { id, ...data } = editForm;
      await userApi.update(id, data);
      setEditOpen(false);
      setEditForm({ id: '', name: '', email: '', role: '', department_id: '' });
      fetchUsers();
    } catch (err) {
      console.error('编辑用户失败', err);
    }
  };

  // 重置密码
  const handleResetPassword = async () => {
    if (!selectedUser) return;
    try {
      await userApi.resetPassword(selectedUser.id);
      setResetPwdOpen(false);
      setSelectedUser(null);
    } catch (err) {
      console.error('重置密码失败', err);
    }
  };

  // 切换用户启用/禁用状态
  const handleToggleStatus = async () => {
    if (!selectedUser) return;
    try {
      await userApi.update(selectedUser.id, { is_active: !selectedUser.is_active });
      setToggleStatusOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (err) {
      console.error('切换用户状态失败', err);
    }
  };

  // 打开编辑对话框
  const openEditDialog = (user: User) => {
    setEditForm({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department_id: user.department_id,
    });
    setEditOpen(true);
  };

  // 表格列定义
  const columns: Column<User>[] = [
    { id: 'name', label: '姓名', minWidth: 100 },
    { id: 'email', label: '用户名', minWidth: 150 },
    {
      id: 'role',
      label: '角色',
      minWidth: 100,
      render: (row) => row.role,
    },
    {
      id: 'department_id',
      label: '部门',
      minWidth: 120,
      render: (row) => getDeptName(row.department_id),
    },
    {
      id: 'is_active',
      label: '状态',
      minWidth: 80,
      render: (row) => <StatusBadge status={row.is_active ? '正常' : '已禁用'} />,
    },
    {
      id: 'actions',
      label: '操作',
      minWidth: 200,
      align: 'center',
      render: (row) => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="编辑">
            <IconButton size="small" color="primary" onClick={() => openEditDialog(row)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="重置密码">
            <IconButton
              size="small"
              color="warning"
              onClick={() => {
                setSelectedUser(row);
                setResetPwdOpen(true);
              }}
            >
              <VpnKeyIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={row.is_active}
                color={row.is_active ? 'success' : 'error'}
                onChange={() => {
                  setSelectedUser(row);
                  setToggleStatusOpen(true);
                }}
              />
            }
            label={row.is_active ? '启用' : '禁用'}
            labelPlacement="start"
            sx={{ mr: 0, '& .MuiFormControlLabel-label': { fontSize: 12 } }}
          />
        </Box>
      ),
    },
  ];

  if (!canManageSystem()) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <StatusBadge status="已禁用" /> 您没有权限访问此页面
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader
        title="用户管理"
        subtitle="管理系统用户账号、角色及权限"
        action={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
          >
            新建用户
          </Button>
        }
      />

      <DataTable<User>
        columns={columns}
        rows={users}
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        loading={loading}
        rowKey="id"
      />

      {/* 新建用户对话框 */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>新建用户</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          <TextField
            label="姓名"
            required
            value={createForm.name}
            onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
            fullWidth
            size="small"
          />
          <TextField
            label="用户名（邮箱）"
            required
            value={createForm.email}
            onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
            fullWidth
            size="small"
          />
          <TextField
            label="密码"
            type="password"
            required
            value={createForm.password}
            onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
            fullWidth
            size="small"
          />
          <FormControl size="small" fullWidth required>
            <InputLabel>角色</InputLabel>
            <Select
              value={createForm.role}
              label="角色"
              onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
            >
              {USER_ROLE_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth required>
            <InputLabel>部门</InputLabel>
            <Select
              value={createForm.department_id}
              label="部门"
              onChange={(e) => setCreateForm({ ...createForm, department_id: e.target.value })}
            >
              {departments.map((dept) => (
                <MenuItem key={dept.id} value={dept.id}>
                  {dept.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleCreate}>
            确认创建
          </Button>
        </DialogActions>
      </Dialog>

      {/* 编辑用户对话框 */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>编辑用户</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          <TextField
            label="姓名"
            required
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            fullWidth
            size="small"
          />
          <TextField
            label="用户名（邮箱）"
            required
            value={editForm.email}
            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
            fullWidth
            size="small"
          />
          <FormControl size="small" fullWidth required>
            <InputLabel>角色</InputLabel>
            <Select
              value={editForm.role}
              label="角色"
              onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
            >
              {USER_ROLE_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth required>
            <InputLabel>部门</InputLabel>
            <Select
              value={editForm.department_id}
              label="部门"
              onChange={(e) => setEditForm({ ...editForm, department_id: e.target.value })}
            >
              {departments.map((dept) => (
                <MenuItem key={dept.id} value={dept.id}>
                  {dept.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleEdit}>
            保存修改
          </Button>
        </DialogActions>
      </Dialog>

      {/* 重置密码确认对话框 */}
      <ConfirmDialog
        open={resetPwdOpen}
        title="重置密码"
        message={`确定要重置用户「${selectedUser?.name}」的密码吗？重置后密码将恢复为默认密码。`}
        confirmText="确认重置"
        confirmColor="warning"
        onConfirm={handleResetPassword}
        onCancel={() => {
          setResetPwdOpen(false);
          setSelectedUser(null);
        }}
      />

      {/* 启用/禁用确认对话框 */}
      <ConfirmDialog
        open={toggleStatusOpen}
        title={selectedUser?.is_active ? '禁用用户' : '启用用户'}
        message={`确定要${selectedUser?.is_active ? '禁用' : '启用'}用户「${selectedUser?.name}」吗？`}
        confirmText="确认"
        confirmColor={selectedUser?.is_active ? 'error' : 'primary'}
        onConfirm={handleToggleStatus}
        onCancel={() => {
          setToggleStatusOpen(false);
          setSelectedUser(null);
        }}
      />
    </Box>
  );
};

export default UserManagement;
