import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Paper,
  TextField,
  IconButton,
  Typography,
  Avatar,
  CircularProgress,
  Fab,
  Zoom,
} from '@mui/material';
import {
  Send as SendIcon,
  Chat as ChatIcon,
  Close as CloseIcon,
  SmartToy as AIIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { chatApi, ChatMessage } from '../../api/chat';

/** AI对话浮窗组件 */
const ChatPanel: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  // 首次打开时获取问候语
  const handleOpen = async () => {
    setOpen(true);
    if (!initialized) {
      setInitialized(true);
      setLoading(true);
      try {
        const res = await chatApi.greeting();
        const aiMsg: ChatMessage = {
          type: 'ai',
          text: res.data.data.message,
          timestamp: new Date().toISOString(),
          data: res.data.data.data,
        };
        setMessages([aiMsg]);
      } catch {
        setMessages([{
          type: 'ai',
          text: '你好！我是你的工作助手。试试说"看看我的计划"或"帮我总结一下"。',
          timestamp: new Date().toISOString(),
        }]);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setInput('');
    const userMsg: ChatMessage = {
      type: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await chatApi.send(text);
      const aiMsg: ChatMessage = {
        type: 'ai',
        text: res.data.data.message,
        timestamp: new Date().toISOString(),
        data: res.data.data.data,
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch {
      setMessages(prev => [...prev, {
        type: 'ai',
        text: '抱歉，处理出错，请稍后再试。',
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* 浮动按钮 */}
      <Zoom in={!open}>
        <Fab
          color="primary"
          sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 1300 }}
          onClick={handleOpen}
        >
          <ChatIcon />
        </Fab>
      </Zoom>

      {/* 对话面板 */}
      <Zoom in={open}>
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            width: 380,
            height: 560,
            maxWidth: 'calc(100vw - 48px)',
            maxHeight: 'calc(100vh - 120px)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 1300,
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          {/* 头部 */}
          <Box sx={{
            p: 1.5,
            bgcolor: 'primary.main',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AIIcon />
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>AI 工作助手</Typography>
            </Box>
            <IconButton size="small" sx={{ color: '#fff' }} onClick={() => setOpen(false)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* 消息区域 */}
          <Box
            ref={listRef}
            sx={{
              flex: 1,
              overflow: 'auto',
              p: 1.5,
              bgcolor: '#f5f5f5',
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
            }}
          >
            {messages.length === 0 && !loading && (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                <Typography variant="body2" color="text.secondary">
                  发送消息开始对话
                </Typography>
              </Box>
            )}

            {messages.map((msg, idx) => (
              <Box
                key={idx}
                sx={{
                  display: 'flex',
                  gap: 1,
                  flexDirection: msg.type === 'user' ? 'row-reverse' : 'row',
                  alignItems: 'flex-start',
                }}
              >
                <Avatar
                  sx={{
                    width: 30,
                    height: 30,
                    bgcolor: msg.type === 'user' ? 'primary.main' : '#534AB7',
                  }}
                >
                  {msg.type === 'user' ? <PersonIcon sx={{ fontSize: 18 }} /> : <AIIcon sx={{ fontSize: 18 }} />}
                </Avatar>
                <Paper
                  sx={{
                    p: 1.5,
                    maxWidth: '75%',
                    bgcolor: msg.type === 'user' ? 'primary.main' : '#fff',
                    color: msg.type === 'user' ? '#fff' : 'text.primary',
                    borderRadius: 2,
                    borderTopLeftRadius: msg.type === 'ai' ? 0 : 2,
                    borderTopRightRadius: msg.type === 'user' ? 0 : 2,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    fontSize: 13,
                    lineHeight: 1.6,
                  }}
                >
                  {msg.text}
                </Paper>
              </Box>
            ))}

            {loading && (
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', pl: 1 }}>
                <CircularProgress size={16} />
                <Typography variant="caption" color="text.secondary">正在思考...</Typography>
              </Box>
            )}
          </Box>

          {/* 输入区域 */}
          <Box sx={{ p: 1.5, borderTop: '1px solid #e0e0e0', bgcolor: '#fff' }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="输入指令..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                multiline
                maxRows={3}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
              <IconButton
                color="primary"
                onClick={handleSend}
                disabled={!input.trim() || loading}
                sx={{ alignSelf: 'flex-end' }}
              >
                <SendIcon />
              </IconButton>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, pl: 1 }}>
              试试："创建一条计划" "更新进度到60%" "看看我的预算"
            </Typography>
          </Box>
        </Paper>
      </Zoom>
    </>
  );
};

export default ChatPanel;
