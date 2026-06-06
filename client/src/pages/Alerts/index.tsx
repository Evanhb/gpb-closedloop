import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Badge,
  Divider,
  Chip,
  IconButton,
  Tooltip,
  Stack,
} from '@mui/material';
import {
  Notifications as AlertIcon,
  AccountBalanceWallet as BudgetAlertIcon,
  Assignment as PlanAlertIcon,
  Flag as GoalAlertIcon,
  DoneAll as MarkAllReadIcon,
  CheckCircle as ReadIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/Common/PageHeader';
import { useAlertStore } from '../../stores/alertStore';
import { formatDate } from '../../utils/formatters';
import { ALERT_TYPE_OPTIONS } from '../../utils/constants';
import type { Alert } from '../../types';

/** 预警类型到图标的映射 */
const alertTypeIconMap: Record<string, React.ReactNode> = {
  '预算超支': <BudgetAlertIcon color="error" />,
  '计划延期': <PlanAlertIcon color="warning" />,
  '目标滞后': <GoalAlertIcon color="error" />,
};

/** 预警类型到跳转路径的映射 */
const alertTypeRouteMap: Record<string, string> = {
  '预算超支': '/budgets',
  '计划延期': '/plans',
  '目标滞后': '/goals',
};

/** 预警类型分组标签 */
const alertGroupLabels: Record<string, string> = {
  '预算超支': '预算预警',
  '计划延期': '计划预警',
  '目标滞后': '目标预警',
};

/** 预警中心页面 */
const AlertCenter: React.FC = () => {
  const navigate = useNavigate();
  const {
    items,
    unreadCount,
    page,
    pageSize,
    fetchItems,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
  } = useAlertStore();

  // 筛选状态
  const [filterType, setFilterType] = useState<string>('');

  // 加载列表
  const loadList = useCallback(() => {
    const filter: { page?: number; pageSize?: number; type?: string } = {
      page,
      pageSize,
    };
    if (filterType) filter.type = filterType;
    fetchItems(filter);
  }, [page, pageSize, filterType, fetchItems]);

  useEffect(() => {
    loadList();
    fetchUnreadCount();
  }, [loadList, fetchUnreadCount]);

  // 按类型分组
  const groupedAlerts = useMemo(() => {
    const groups: Record<string, Alert[]> = {};
    items.forEach((alert) => {
      const type = alert.type || '其他';
      if (!groups[type]) groups[type] = [];
      groups[type].push(alert);
    });
    return groups;
  }, [items]);

  // 点击预警项
  const handleAlertClick = (alert: Alert) => {
    // 标记已读
    if (alert.status === '未读') {
      markAsRead(alert.id);
    }
    // 跳转到对应业务页面
    const route = alertTypeRouteMap[alert.type];
    if (route) {
      // 如果有目标ID，跳转到详情
      if (alert.target_type === 'goal' && alert.target_id) {
        navigate(`/goals/${alert.target_id}`);
      } else if (alert.target_type === 'plan' && alert.target_id) {
        navigate(`/plans/${alert.target_id}`);
      } else if (alert.target_type === 'budget' && alert.target_id) {
        navigate(`/budgets/${alert.target_id}`);
      } else {
        navigate(route);
      }
    }
  };

  // 全部已读
  const handleMarkAllRead = async () => {
    await markAllAsRead();
    loadList();
  };

  return (
    <Box>
      <PageHeader
        title="预警中心"
        subtitle="查看系统自动触发的各类预警信息"
        action={
          <Stack direction="row" spacing={1} alignItems="center">
            <Badge badgeContent={unreadCount} color="error" max={99}>
              <AlertIcon />
            </Badge>
            {unreadCount > 0 && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<MarkAllReadIcon />}
                onClick={handleMarkAllRead}
              >
                全部已读
              </Button>
            )}
          </Stack>
        }
      />

      {/* 类型筛选 */}
      <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
        <Chip
          label="全部"
          variant={filterType === '' ? 'filled' : 'outlined'}
          color={filterType === '' ? 'primary' : 'default'}
          onClick={() => setFilterType('')}
        />
        {ALERT_TYPE_OPTIONS.map((opt) => (
          <Chip
            key={opt.value}
            label={opt.label}
            variant={filterType === opt.value ? 'filled' : 'outlined'}
            color={filterType === opt.value ? 'primary' : 'default'}
            onClick={() => setFilterType(opt.value)}
          />
        ))}
      </Box>

      {/* 按类型分组显示 */}
      {Object.keys(groupedAlerts).length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="body1" color="text.secondary">
              暂无预警信息
            </Typography>
          </CardContent>
        </Card>
      ) : (
        Object.entries(groupedAlerts).map(([type, alerts]) => (
          <Card key={type} sx={{ mb: 2 }}>
            <CardContent sx={{ pb: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                {alertTypeIconMap[type] || <AlertIcon />}
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {alertGroupLabels[type] || type}
                </Typography>
                <Chip
                  label={`${alerts.length} 条`}
                  size="small"
                  color="primary"
                  variant="outlined"
                />
              </Box>
              <Divider />
              <List disablePadding>
                {alerts.map((alert) => (
                  <ListItem
                    key={alert.id}
                    disablePadding
                    sx={{
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      '&:last-child': { borderBottom: 'none' },
                    }}
                  >
                    <ListItemButton
                      onClick={() => handleAlertClick(alert)}
                      sx={{
                        backgroundColor: alert.status === '未读' ? 'action.hover' : 'transparent',
                        '&:hover': { backgroundColor: 'action.selected' },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 40 }}>
                        {alertTypeIconMap[alert.type] || <AlertIcon />}
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography
                              variant="body1"
                              sx={{
                                fontWeight: alert.status === '未读' ? 600 : 400,
                                flex: 1,
                              }}
                            >
                              {alert.title}
                            </Typography>
                            {alert.status === '未读' && (
                              <Chip label="未读" size="small" color="error" />
                            )}
                          </Box>
                        }
                        secondary={
                          <Box component="span" sx={{ display: 'block' }}>
                            <Typography variant="body2" color="text.secondary" component="span">
                              {alert.message}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" component="span" sx={{ display: 'block', mt: 0.5 }}>
                              关联：{alert.target_name} | 触发时间：{formatDate(alert.triggered_at)}
                            </Typography>
                          </Box>
                        }
                      />
                      {alert.status === '未读' && (
                        <Tooltip title="标记已读">
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              markAsRead(alert.id);
                            }}
                          >
                            <ReadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        ))
      )}
    </Box>
  );
};

export default AlertCenter;
