import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Divider,
  Chip,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  AutoAwesome as AIIcon,
  Description as ReportIcon,
  Analytics as AnalyticsIcon,
  ArrowForward as ArrowIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';
import PageHeader from '../../components/Common/PageHeader';
import { aiApi } from '../../api/ai';
import { goalApi } from '../../api/goals';
import { formatCurrency, formatPercent } from '../../utils/formatters';
import { AI_REPORT_TYPE_OPTIONS } from '../../utils/constants';
import type { Goal } from '../../types';

/** AI助手页面 — AI拆解、智能报告、三位一体分析 */
const Assistant: React.FC = () => {
  // === AI拆解面板 ===
  const [goals, setGoals] = useState<Goal[]>([]);
  const [decomposeGoalId, setDecomposeGoalId] = useState('');
  const [decomposeResult, setDecomposeResult] = useState<Record<string, unknown>[] | null>(null);
  const [decomposeLoading, setDecomposeLoading] = useState(false);

  // === 智能报告 ===
  const [reportType, setReportType] = useState('日报');
  const [reportDept, setReportDept] = useState('');
  const [reportResult, setReportResult] = useState<Record<string, unknown> | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // === 三位一体分析 ===
  const [trinityGoalId, setTrinityGoalId] = useState('');
  const [trinityResult, setTrinityResult] = useState<Record<string, unknown> | null>(null);
  const [trinityLoading, setTrinityLoading] = useState(false);

  // 加载目标列表
  const fetchGoals = useCallback(async () => {
    try {
      const res = await goalApi.list({ pageSize: 999 });
      setGoals(res.data.data.items);
    } catch (err) {
      console.error('获取目标列表失败', err);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  // AI拆解
  const handleDecompose = async () => {
    if (!decomposeGoalId) return;
    setDecomposeLoading(true);
    setDecomposeResult(null);
    try {
      const res = await aiApi.decomposeGoal(decomposeGoalId);
      setDecomposeResult(res.data.data);
    } catch (err) {
      console.error('AI拆解失败', err);
      setDecomposeResult([]);
    } finally {
      setDecomposeLoading(false);
    }
  };

  // 生成报告
  const handleGenerateReport = async () => {
    setReportLoading(true);
    setReportResult(null);
    try {
      let res;
      const today = new Date().toISOString().split('T')[0];
      switch (reportType) {
        case '周报': {
          const weekStart = new Date();
          weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
          res = await aiApi.generateWeeklyReport({
            department_id: reportDept || undefined,
            week_start: weekStart.toISOString().split('T')[0],
          });
          break;
        }
        case '月报': {
          const month = today.substring(0, 7);
          res = await aiApi.generateMonthlyReport({
            department_id: reportDept || undefined,
            month,
          });
          break;
        }
        default: {
          res = await aiApi.generateDailyReport({
            department_id: reportDept || undefined,
            date: today,
          });
          break;
        }
      }
      setReportResult(res.data.data);
    } catch (err) {
      console.error('生成报告失败', err);
      setReportResult({});
    } finally {
      setReportLoading(false);
    }
  };

  // 三位一体分析
  const handleTrinityAnalysis = async () => {
    if (!trinityGoalId) return;
    setTrinityLoading(true);
    setTrinityResult(null);
    try {
      const res = await aiApi.trinityAnalysis({ goal_id: trinityGoalId });
      setTrinityResult(res.data.data);
    } catch (err) {
      console.error('三位一体分析失败', err);
      setTrinityResult({});
    } finally {
      setTrinityLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader
        title="AI助手"
        subtitle="AI智能拆解、自动报告与三位一体分析"
      />

      <Grid container spacing={3}>
        {/* AI拆解面板 */}
        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <AIIcon color="primary" />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>AI目标拆解</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                选择目标，AI自动拆解为可执行的子计划
              </Typography>
              <FormControl size="small" fullWidth sx={{ mb: 2 }}>
                <InputLabel>选择目标</InputLabel>
                <Select
                  value={decomposeGoalId}
                  label="选择目标"
                  onChange={(e) => setDecomposeGoalId(e.target.value)}
                >
                  <MenuItem value="">请选择目标</MenuItem>
                  {goals.map((g) => (
                    <MenuItem key={g.id} value={g.id}>
                      {g.name} ({g.status})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button
                variant="contained"
                fullWidth
                startIcon={decomposeLoading ? <CircularProgress size={16} color="inherit" /> : <AIIcon />}
                onClick={handleDecompose}
                disabled={!decomposeGoalId || decomposeLoading}
              >
                {decomposeLoading ? '拆解中...' : '开始拆解'}
              </Button>

              {decomposeResult && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>拆解结果</Typography>
                  {decomposeResult.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">暂无拆解结果</Typography>
                  ) : (
                    <List dense>
                      {decomposeResult.map((plan, idx) => (
                        <ListItem key={idx} sx={{ bgcolor: '#f5f5f5', borderRadius: 1, mb: 0.5 }}>
                          <ListItemIcon sx={{ minWidth: 30 }}>
                            <ArrowIcon fontSize="small" color="primary" />
                          </ListItemIcon>
                          <ListItemText
                            primary={String(plan.name || `子计划 ${idx + 1}`)}
                            secondary={plan.description ? String(plan.description) : undefined}
                          />
                        </ListItem>
                      ))}
                    </List>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* 智能报告 */}
        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <ReportIcon color="secondary" />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>智能报告</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                选择报告类型，AI自动读取任务数据生成报告
              </Typography>
              <FormControl size="small" fullWidth sx={{ mb: 2 }}>
                <InputLabel>报告类型</InputLabel>
                <Select
                  value={reportType}
                  label="报告类型"
                  onChange={(e) => setReportType(e.target.value)}
                >
                  {AI_REPORT_TYPE_OPTIONS.filter((o: { label: string; value: string }) => o.value !== '复盘').map((opt: { label: string; value: string }) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" fullWidth sx={{ mb: 2 }}>
                <InputLabel>部门（可选）</InputLabel>
                <Select
                  value={reportDept}
                  label="部门（可选）"
                  onChange={(e) => setReportDept(e.target.value)}
                >
                  <MenuItem value="">全部部门</MenuItem>
                </Select>
              </FormControl>
              <Button
                variant="contained"
                color="secondary"
                fullWidth
                startIcon={reportLoading ? <CircularProgress size={16} color="inherit" /> : <ReportIcon />}
                onClick={handleGenerateReport}
                disabled={reportLoading}
              >
                {reportLoading ? '生成中...' : `生成${reportType}`}
              </Button>

              {!!reportResult && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>报告内容</Typography>
                  <Box sx={{ bgcolor: '#f5f5f5', borderRadius: 1, p: 2, maxHeight: 400, overflow: 'auto' }}>
                    {reportResult.title != null && (
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                        {String(reportResult.title)}
                      </Typography>
                    )}
                    {reportResult.content ? (
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                        {String(reportResult.content)}
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        报告生成完成，暂无详细内容
                      </Typography>
                    )}
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* 三位一体分析 */}
        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <AnalyticsIcon sx={{ color: '#ff9800' }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>三位一体分析</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                选择目标，展示目标-计划-预算的关联分析
              </Typography>
              <FormControl size="small" fullWidth sx={{ mb: 2 }}>
                <InputLabel>选择目标</InputLabel>
                <Select
                  value={trinityGoalId}
                  label="选择目标"
                  onChange={(e) => setTrinityGoalId(e.target.value)}
                >
                  <MenuItem value="">请选择目标</MenuItem>
                  {goals.map((g) => (
                    <MenuItem key={g.id} value={g.id}>
                      {g.name} ({g.status})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button
                variant="contained"
                sx={{ backgroundColor: '#ff9800', '&:hover': { backgroundColor: '#f57c00' } }}
                fullWidth
                startIcon={trinityLoading ? <CircularProgress size={16} color="inherit" /> : <AnalyticsIcon />}
                onClick={handleTrinityAnalysis}
                disabled={!trinityGoalId || trinityLoading}
              >
                {trinityLoading ? '分析中...' : '开始分析'}
              </Button>

              {!!trinityResult && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>分析结果</Typography>

                  {/* 目标概要 */}
                  {!!trinityResult.goal && (
                    <Box sx={{ mb: 2 }}>
                      <Chip label="目标" color="primary" size="small" sx={{ mb: 0.5 }} />
                      <Box sx={{ bgcolor: '#e3f2fd', borderRadius: 1, p: 1.5 }}>
                        <Typography variant="body2">
                          <strong>名称：</strong>{String((trinityResult.goal as Record<string, unknown>).name || '-')}
                        </Typography>
                        <Typography variant="body2">
                          <strong>进度：</strong>{formatPercent(Number((trinityResult.goal as Record<string, unknown>).progress || 0))}
                        </Typography>
                        <Typography variant="body2">
                          <strong>状态：</strong>{String((trinityResult.goal as Record<string, unknown>).status || '-')}
                        </Typography>
                      </Box>
                    </Box>
                  )}

                  {/* 关联计划 */}
                  {!!trinityResult.plans && (
                    <Box sx={{ mb: 2 }}>
                      <Chip label="关联计划" color="success" size="small" sx={{ mb: 0.5 }} />
                      <Box sx={{ bgcolor: '#e8f5e9', borderRadius: 1, p: 1 }}>
                        {(trinityResult.plans as Record<string, unknown>[]).length === 0 ? (
                          <Typography variant="body2" color="text.secondary">暂无关联计划</Typography>
                        ) : (
                          (trinityResult.plans as Record<string, unknown>[]).map((plan: Record<string, unknown>, idx: number) => (
                            <Box key={idx} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                              <CheckIcon fontSize="small" color="success" />
                              <Typography variant="body2">
                                {String(plan.name || '-')} — {String(plan.status || '-')}
                              </Typography>
                            </Box>
                          ))
                        )}
                      </Box>
                    </Box>
                  )}

                  {/* 关联预算 */}
                  {!!trinityResult.budgets && (
                    <Box sx={{ mb: 2 }}>
                      <Chip label="关联预算" color="warning" size="small" sx={{ mb: 0.5 }} />
                      <Box sx={{ bgcolor: '#fff3e0', borderRadius: 1, p: 1 }}>
                        {(trinityResult.budgets as Record<string, unknown>[]).length === 0 ? (
                          <Typography variant="body2" color="text.secondary">暂无关联预算</Typography>
                        ) : (
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>预算名称</TableCell>
                                  <TableCell align="right">总额</TableCell>
                                  <TableCell align="right">已用</TableCell>
                                  <TableCell>状态</TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {(trinityResult.budgets as Record<string, unknown>[]).map((budget: Record<string, unknown>, idx: number) => (
                                  <TableRow key={idx}>
                                    <TableCell>{String(budget.name || '-')}</TableCell>
                                    <TableCell align="right">
                                      {formatCurrency(Number(budget.total_amount || 0))}
                                    </TableCell>
                                    <TableCell align="right">
                                      {formatCurrency(Number(budget.used_amount || 0))}
                                    </TableCell>
                                    <TableCell>{String(budget.status || '-')}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        )}
                      </Box>
                    </Box>
                  )}

                  {/* 分析建议 */}
                  {!!trinityResult.suggestions && (
                    <Box>
                      <Chip label="AI建议" color="info" size="small" sx={{ mb: 0.5 }} />
                      <Box sx={{ bgcolor: '#f5f5f5', borderRadius: 1, p: 1.5 }}>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                          {String(trinityResult.suggestions)}
                        </Typography>
                      </Box>
                    </Box>
                  )}

                  {!trinityResult.goal && !trinityResult.plans && !trinityResult.budgets && (
                    <Typography variant="body2" color="text.secondary">分析完成，暂无详细数据</Typography>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Assistant;
