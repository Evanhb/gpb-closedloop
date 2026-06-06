import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Box,
  Divider,
  Collapse,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import FlagIcon from '@mui/icons-material/Flag';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SettingsIcon from '@mui/icons-material/Settings';
import BusinessIcon from '@mui/icons-material/Business';
import PeopleIcon from '@mui/icons-material/People';
import SecurityIcon from '@mui/icons-material/Security';
import HistoryIcon from '@mui/icons-material/History';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

interface SidebarProps {
  drawerWidth: number;
  mobileOpen: boolean;
  onToggle: () => void;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  children?: NavItem[];
}

const navItems: NavItem[] = [
  { label: '工作台', path: '/dashboard', icon: <DashboardIcon /> },
  { label: '目标管理', path: '/goals', icon: <FlagIcon /> },
  { label: '计划管理', path: '/plans', icon: <AssignmentIcon /> },
  { label: '预算管理', path: '/budgets', icon: <AccountBalanceWalletIcon /> },
  {
    label: '报表中心',
    path: '/reports',
    icon: <AssessmentIcon />,
    children: [
      { label: '日报', path: '/reports/daily', icon: <AssessmentIcon /> },
      { label: '周报', path: '/reports/weekly', icon: <AssessmentIcon /> },
      { label: '月报', path: '/reports/monthly', icon: <AssessmentIcon /> },
      { label: '三位一体', path: '/reports/trinity', icon: <AssessmentIcon /> },
    ],
  },
  {
    label: '系统管理',
    path: '/system',
    icon: <SettingsIcon />,
    children: [
      { label: '部门管理', path: '/system/departments', icon: <BusinessIcon /> },
      { label: '用户管理', path: '/system/users', icon: <PeopleIcon /> },
      { label: '角色权限', path: '/system/roles', icon: <SecurityIcon /> },
      { label: '操作日志', path: '/system/logs', icon: <HistoryIcon /> },
    ],
  },
];

const Sidebar: React.FC<SidebarProps> = ({ drawerWidth, mobileOpen, onToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [systemOpen, setSystemOpen] = React.useState(
    location.pathname.startsWith('/system')
  );
  const [reportOpen, setReportOpen] = React.useState(
    location.pathname.startsWith('/reports')
  );

  const handleNavigate = (path: string) => {
    navigate(path);
    if (mobileOpen) {
      onToggle();
    }
  };

  const isActive = (path: string) => {
    if (path === '/dashboard') return location.pathname === '/dashboard';
    return location.pathname.startsWith(path);
  };

  const drawerContent = (
    <Box>
      <Toolbar sx={{ justifyContent: 'center', py: 2 }}>
        <Typography variant="h6" noWrap component="div" sx={{ fontWeight: 700, color: 'primary.main' }}>
          GPB经营闭环
        </Typography>
      </Toolbar>
      <Divider />
      <List sx={{ px: 1 }}>
        {navItems.map((item) => {
          if (item.children) {
            const open =
              item.path === '/system' ? systemOpen : reportOpen;
            const toggleOpen =
              item.path === '/system'
                ? () => setSystemOpen((prev) => !prev)
                : () => setReportOpen((prev) => !prev);
            return (
              <React.Fragment key={item.path}>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={toggleOpen}
                    selected={isActive(item.path)}
                    sx={{
                      borderRadius: 1,
                      mb: 0.5,
                      '&.Mui-selected': {
                        backgroundColor: 'primary.light',
                        color: 'primary.contrastText',
                        '&:hover': { backgroundColor: 'primary.light' },
                        '& .MuiListItemIcon-root': { color: 'primary.contrastText' },
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
                    <ListItemText primary={item.label} />
                    {open ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  </ListItemButton>
                </ListItem>
                <Collapse in={open} timeout="auto" unmountOnExit>
                  <List component="div" disablePadding>
                    {item.children.map((child) => (
                      <ListItemButton
                        key={child.path}
                        sx={{
                          pl: 4,
                          borderRadius: 1,
                          mb: 0.5,
                          ml: 2,
                          '&.Mui-selected': {
                            backgroundColor: 'primary.light',
                            color: 'primary.contrastText',
                            '&:hover': { backgroundColor: 'primary.light' },
                          },
                        }}
                        selected={location.pathname === child.path}
                        onClick={() => handleNavigate(child.path)}
                      >
                        <ListItemIcon sx={{ minWidth: 40 }}>{child.icon}</ListItemIcon>
                        <ListItemText primary={child.label} />
                      </ListItemButton>
                    ))}
                  </List>
                </Collapse>
              </React.Fragment>
            );
          }

          return (
            <ListItem key={item.path} disablePadding>
              <ListItemButton
                selected={isActive(item.path)}
                onClick={() => handleNavigate(item.path)}
                sx={{
                  borderRadius: 1,
                  mb: 0.5,
                  '&.Mui-selected': {
                    backgroundColor: 'primary.light',
                    color: 'primary.contrastText',
                    '&:hover': { backgroundColor: 'primary.light' },
                    '& .MuiListItemIcon-root': { color: 'primary.contrastText' },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
    </Box>
  );

  return (
    <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}>
      {/* 移动端抽屉 */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
        }}
      >
        {drawerContent}
      </Drawer>
      {/* 桌面端抽屉 */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
        }}
        open
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
};

export default Sidebar;
