import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { config } from '../config';

// Ensure the data directory exists
const dbDir: string = path.dirname(config.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Create database connection instance
const db: Database.Database = new Database(config.dbPath, {
  verbose: process.env.NODE_ENV !== 'production' ? console.log : undefined,
});

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');

// Enable foreign key constraints
db.pragma('foreign_keys = ON');

export { db };
