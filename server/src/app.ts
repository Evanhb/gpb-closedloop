import express from 'express';
import cors from 'cors';
import { logger } from './middleware/logger';
import { errorHandler } from './middleware/errorHandler';

// Route imports
import authRoutes from './routes/auth';
import goalRoutes from './routes/goals';
import planRoutes from './routes/plans';
import budgetRoutes from './routes/budgets';
import consumptionRoutes from './routes/consumptions';
import userRoutes from './routes/users';
import departmentRoutes from './routes/departments';
import reportRoutes from './routes/reports';
import alertRoutes from './routes/alerts';
import aiRoutes from './routes/ai';
import logRoutes from './routes/logs';
import chatRoutes from './routes/chat';

const app = express();

// Apply CORS middleware
app.use(cors());

// Parse JSON request bodies
app.use(express.json());

// Apply operation logger middleware (before routes)
app.use(logger);

// Health check route
app.get('/api/health', (_req: express.Request, res: express.Response) => {
  res.json({
    code: 0,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
    message: 'success',
  });
});

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/consumptions', consumptionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/chat', chatRoutes);

// Apply global error handler (after all routes)
app.use(errorHandler);

export default app;
