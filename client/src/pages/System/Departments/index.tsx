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
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon } from '@mui/icons-material';
import PageHeader from '../../../components/Common/PageHeader';
import DataTable from '../../../components/Common/DataTable';
import StatusBadge from '../../../components/Common/StatusBadge';
import ConfirmDialog from '../../../components/Common/ConfirmDialog';
import { departmentApi } from '../../../api/departments';
import { userApi } from '../../../api/users';
import { usePermission } from '../../../hooks/usePermission';
import type { Department, CreateDepartmentDTO, UpdateDepartmentDTO, User } from '../../../types';
import type { Column } from '../../../components/Common/DataTable';

/** 部门管理页面 */
const DepartmentManagement: React.FC = () => {
  const { canManageSystem } = usePermission();

  // 列表数据
  const [departments, setDepartments] = useState<Department[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  // 用户列表（用于选择负责人）
  const [users, setUsers] = useState<User[]>([]);

  // 对话框状态
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [toggleStatusOpen, setToggleStatusOpen] = useState(false);

  // 表单数据
  const [createForm, setCreateForm] = useState<CreateDepartmentDTO>({
    name: '',
    manager_id: '',
    description: '',
  });
  const [editForm, setEditForm] = useState<UpdateDepartmentDTO & { id: string }>({
    id: '',
    name: '',
    manager_id: '',
    description: '',
  });
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);

  // 每个部门的人数缓存
  const [deptMemberCount, setDeptMemberCount] = useState<Record<string, number>>({});

  // 加载部门列表
  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await departmentApi.list({ page, pageSize });
      setDepartments(res.data.data.items);
      setTotal(res.data.data.total);
    } catch (err) {
      console.error('获取部门列表失败', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  // 加载用户列表（用于选择负责人和统计人数）
  const fetchUsers = useCallback(async () => {
    try {
      const res = await userApi.list({ pageSize: 999 });
      const userList: User[] = res.data.data.items;
      setUsers(userList);
      // 按部门统计人数
      const countMap: Record<string, number> = {};
      userList.forEach((u) => {
        countMap[u.department_id] = (countMap[u.department_id] || 0) + 1;
      });
      setDeptMemberCount(countMap);
    } catch (err) {
      console.error('获取用户列表失败', err);
    }
  }, []);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // 获取负责人名称
  const getManagerName = (managerId: string | null): string => {
    if (!managerId) return '-';
    const user = users.find((u) => u.id === managerId);
    return user ? user.name : '-';
  };

  // 创建部门
  const handleCreate = async () => {
    if (!createForm.name?.trim()) return;
    try {
      await departmentApi.create(createForm);
      setCreateOpen(false);
      setCreateForm({ name: '', manager_id: '', description: '' });
      fetchDepartments();
    } catch (err) {
      console.error('创建部门失败', err);
    }
  };

  // 编辑部门
  const handleEdit = async () => {
    if (!editForm.id) return;
    try {
      const { id, ...data } = editForm;
      await departmentApi.update(id, data);
      setEditOpen(false);
      setEditForm({ id: '', name: '', manager_id: '', description: '' });
      fetchDepartments();
    } catch (err) {
      console.error('编辑部门失败', err);
    }
  };

  // 切换部门状态（删除/恢复用模拟）
  const handleToggleStatus = async () => {
    if (!selectedDept) return;
    try {
      if (selectedDept.manager_id) {
        // 启用 → 设置负责人；禁用 → 清除负责人
        await departmentApi.update(selectedDept.id, { manager_id: undefined });
      } else {
        await departmentApi.delete(selectedDept.id);
      }
      setToggleStatusOpen(false);
      setSelectedDept(null);
      fetchDepartments();
    } catch (err) {
      console.error('切换部门状态失败', err);
    }
  };

  // 打开编辑对话框
  const openEditDialog = (dept: Department) => {
    setEditForm({
      id: dept.id,
      name: dept.name,
      manager_id: dept.manager_id || '',
      description: dept.description || '',
    });
    setEditOpen(true);
  };

  // 表格列定义
  const columns: Column<Department>[] = [
    { id: 'name', label: '部门名称', minWidth: 150 },
    {
      id: 'manager_id',
      label: '负责人',
      minWidth: 120,
      render: (row) => getManagerName(row.manager_id),
    },
    {
      id: 'memberCount',
      label: '人数',
      minWidth: 80,
      align: 'center',
      render: (row) => deptMemberCount[row.id] || 0,
    },
    {
      id: 'status',
      label: '状态',
      minWidth: 80,
      render: (row) => <StatusBadge status={row.manager_id ? '正常' : '未启用'} />,
    },
    {
      id: 'actions',
      label: '操作',
      minWidth: 150,
      align: 'center',
      render: (row) => (
        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
          <Tooltip title="编辑">
            <IconButton size="small" color="primary" onClick={() => openEditDialog(row)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            size="small"
            variant="outlined"
            color={row.manager_id ? 'error' : 'success'}
            onClick={() => {
              setSelectedDept(row);
              setToggleStatusOpen(true);
            }}
          >
            {row.manager_id ? '禁用' : '启用'}
          </Button>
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
        title="部门管理"
        subtitle="管理部门信息、负责人及组织架构"
        action={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
          >
            新建部门
          </Button>
        }
      />

      <DataTable<Department>
        columns={columns}
        rows={departments}
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        loading={loading}
        rowKey="id"
      />

      {/* 新建部门对话框 */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>新建部门</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          <TextField
            label="部门名称"
            required
            value={createForm.name}
            onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
            fullWidth
            size="small"
          />
          <FormControl size="small" fullWidth>
            <InputLabel>负责人</InputLabel>
            <Select
              value={createForm.manager_id}
              label="负责人"
              onChange={(e) => setCreateForm({ ...createForm, manager_id: e.target.value })}
            >
              <MenuItem value="">-- 不指定 --</MenuItem>
              {users.map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="描述"
            value={createForm.description}
            onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            fullWidth
            size="small"
            multiline
            rows={3}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleCreate}>
            确认创建
          </Button>
        </DialogActions>
      </Dialog>

      {/* 编辑部门对话框 */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>编辑部门</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}>
          <TextField
            label="部门名称"
            required
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            fullWidth
            size="small"
          />
          <FormControl size="small" fullWidth>
            <InputLabel>负责人</InputLabel>
            <Select
              value={editForm.manager_id}
              label="负责人"
              onChange={(e) => setEditForm({ ...editForm, manager_id: e.target.value })}
            >
              <MenuItem value="">-- 不指定 --</MenuItem>
              {users.map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="描述"
            value={editForm.description}
            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            fullWidth
            size="small"
            multiline
            rows={3}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>取消</Button>
          <Button variant="contained" onClick={handleEdit}>
            保存修改
          </Button>
        </DialogActions>
      </Dialog>

      {/* 启用/禁用确认对话框 */}
      <ConfirmDialog
        open={toggleStatusOpen}
        title={selectedDept?.manager_id ? '禁用部门' : '启用部门'}
        message={`确定要${selectedDept?.manager_id ? '禁用' : '启用'}部门「${selectedDept?.name}」吗？`}
        confirmText="确认"
        confirmColor={selectedDept?.manager_id ? 'error' : 'primary'}
        onConfirm={handleToggleStatus}
        onCancel={() => {
          setToggleStatusOpen(false);
          setSelectedDept(null);
        }}
      />
    </Box>
  );
};

export default DepartmentManagement;
