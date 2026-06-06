import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  InputAdornment,
} from '@mui/material';
import { Search as SearchIcon, FilterList as FilterIcon } from '@mui/icons-material';
import PageHeader from '../../../components/Common/PageHeader';
import DataTable from '../../../components/Common/DataTable';
import { reportApi } from '../../../api/reports';
import { formatDate } from '../../../utils/formatters';
import type { OperationLog, OperationLogFilter } from '../../../types';
import type { Column } from '../../../components/Common/DataTable';

/** 操作日志页面 — 只读 */
const OperationLogs: React.FC = () => {
  // 列表数据
  const [logs, setLogs] = useState<OperationLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);

  // 筛选条件
  const [filterUser, setFilterUser] = useState('');
  const [filterModule, setFilterModule] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [showFilter, setShowFilter] = useState(false);

  // 模块选项
  const moduleOptions = ['目标', '计划', '预算', '消耗', '用户', '部门', '预警', '报表'];

  // 加载日志列表
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const filter: OperationLogFilter = {
        page,
        pageSize,
      };
      if (filterUser) filter.user_id = filterUser;
      if (filterModule) filter.module = filterModule;
      if (filterStartDate) filter.start_date = filterStartDate;
      if (filterEndDate) filter.end_date = filterEndDate;

      const res = await reportApi.getOperationLogs(filter);
      setLogs(res.data.data.items);
      setTotal(res.data.data.total);
    } catch (err) {
      console.error('获取操作日志失败', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filterUser, filterModule, filterStartDate, filterEndDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // 重置筛选
  const handleResetFilter = () => {
    setFilterUser('');
    setFilterModule('');
    setFilterStartDate('');
    setFilterEndDate('');
    setPage(1);
  };

  // 操作类型颜色映射
  const getActionColor = (action: string): string => {
    switch (action) {
      case 'create':
        return '#4caf50';
      case 'update':
        return '#2196f3';
      case 'delete':
        return '#f44336';
      default:
        return '#757575';
    }
  };

  // 表格列定义
  const columns: Column<OperationLog>[] = [
    {
      id: 'user_name',
      label: '操作人',
      minWidth: 100,
      render: (row) => row.user_name || '-',
    },
    {
      id: 'action',
      label: '操作类型',
      minWidth: 100,
      render: (row) => (
        <Box
          component="span"
          sx={{
            px: 1,
            py: 0.5,
            borderRadius: 1,
            fontSize: 12,
            fontWeight: 500,
            color: '#fff',
            backgroundColor: getActionColor(row.action),
          }}
        >
          {row.action === 'create' ? '新增' : row.action === 'update' ? '修改' : row.action === 'delete' ? '删除' : row.action}
        </Box>
      ),
    },
    {
      id: 'module',
      label: '模块',
      minWidth: 100,
      render: (row) => row.module || '-',
    },
    {
      id: 'detail',
      label: '描述',
      minWidth: 250,
      render: (row) => (
        <Box sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {row.detail || '-'}
        </Box>
      ),
    },
    {
      id: 'ip_address',
      label: 'IP',
      minWidth: 130,
      render: (row) => row.ip_address || '-',
    },
    {
      id: 'created_at',
      label: '时间',
      minWidth: 160,
      render: (row) => formatDate(row.created_at),
    },
  ];

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader
        title="操作日志"
        subtitle="查看系统操作记录，所有变更可追溯"
        action={
          <Button
            variant="outlined"
            startIcon={<FilterIcon />}
            onClick={() => setShowFilter(!showFilter)}
            size="small"
          >
            {showFilter ? '收起筛选' : '展开筛选'}
          </Button>
        }
      />

      {/* 筛选条件 */}
      {showFilter && (
        <Box
          sx={{
            display: 'flex',
            gap: 2,
            mb: 2,
            p: 2,
            bgcolor: '#fafafa',
            borderRadius: 1,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <TextField
            label="操作人ID"
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
            size="small"
            sx={{ minWidth: 160 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>模块</InputLabel>
            <Select
              value={filterModule}
              label="模块"
              onChange={(e) => setFilterModule(e.target.value)}
            >
              <MenuItem value="">全部</MenuItem>
              {moduleOptions.map((m) => (
                <MenuItem key={m} value={m}>
                  {m}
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
          <Button variant="text" onClick={handleResetFilter}>
            重置
          </Button>
        </Box>
      )}

      <DataTable<OperationLog>
        columns={columns}
        rows={logs}
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        loading={loading}
        rowKey="id"
        emptyMessage="暂无操作日志"
      />
    </Box>
  );
};

export default OperationLogs;
