import dotenv from 'dotenv';
dotenv.config();

export const config = {
  db: {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'user',
    password: process.env.DB_PASS || '',
    db_port : process.env.DB_PORT || "1433",
    database: process.env.DB_NAME,
    db_dialect: process.env.DB_DIALECT || "mssql"
  },
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  jwtSecret: process.env.JWT_SECRET || 'secret',
};