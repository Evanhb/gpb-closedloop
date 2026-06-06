export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  jwtSecret: process.env.JWT_SECRET || 'gpb-dev-secret-key-2024',
  jwtExpiresIn: '24h',
  dbPath: process.env.DB_PATH || './data/gpb.db',
};
