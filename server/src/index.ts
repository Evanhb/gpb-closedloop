import dotenv from 'dotenv';
import { config } from './config';
import app from './app';
import { db } from './db';
import { initializeSchema } from './db/schema';
import { seedData } from './db/seed';

// Job imports
import { start as startPlanStatusJob } from './jobs/planStatusJob';
import { start as startBudgetStatusJob } from './jobs/budgetStatusJob';
import { start as startGoalProgressJob } from './jobs/goalProgressJob';
import { start as startAlertScanJob } from './jobs/alertScanJob';

// Load environment variables from .env file
dotenv.config();

// Initialize database schema
initializeSchema(db);

// Seed initial data
seedData(db);

// Start the server
const PORT: number = config.port;

app.listen(PORT, () => {
  console.log(`[GPB] Server is running on http://localhost:${PORT}`);
  console.log(`[GPB] Health check: http://localhost:${PORT}/api/health`);

  // Start scheduled jobs
  startPlanStatusJob();
  startBudgetStatusJob();
  startGoalProgressJob();
  startAlertScanJob();
});
