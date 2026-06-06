// ============================================================
// Chat 对话路由
// ============================================================

import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { processMessage, generateGreeting } from '../services/chatService';

const router = Router();

/**
 * POST /api/chat/message
 * 发送消息给 AI 助手
 */
router.post('/message', authenticate, (req: Request, res: Response) => {
  const { text } = req.body;
  const userId = req.user!.userId;

  if (!text || typeof text !== 'string') {
    res.status(400).json({ code: 400, data: null, message: '请提供消息内容' });
    return;
  }

  const result = processMessage(text, userId);
  res.json({
    code: result.type === 'error' ? 1 : 0,
    data: {
      type: result.type,
      message: result.message,
      data: result.data || null,
    },
    message: result.type === 'error' ? result.message : 'success',
  });
});

/**
 * POST /api/chat/greeting
 * 获取初始问候语
 */
router.post('/greeting', authenticate, (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const result = generateGreeting(userId);
  res.json({
    code: 0,
    data: {
      type: result.type,
      message: result.message,
      data: result.data || null,
    },
    message: 'success',
  });
});

export default router;
