// import winston from 'winston';
// import {DailyRotateFile} from 'winston-daily-rotate-file';
import { createLogger, format, transports } from 'winston';
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';

const { combine, timestamp, printf, colorize, errors, json, metadata } = format;

// Ensure log directory exists
const logDir = 'logs';
if (!existsSync(logDir)) {
  mkdirSync(logDir);
}

// Custom format for console output
const consoleFormat = printf(({ level, message, timestamp, stack, ...metadata }) => {
  let log = `${timestamp} [${level}]: ${message}`;
  
  if (stack) {
    log += `\n${stack}`;
  }
  
  if (Object.keys(metadata).length > 0) {
    log += `\n${JSON.stringify(metadata, null, 2)}`;
  }
  
  return log;
});

// Custom format for file output
const fileFormat = printf(({ level, message, timestamp, stack, ...metadata }) => {
  const logEntry: any = {
    timestamp,
    level,
    message,
    ...metadata
  };
  
  if (stack) {
    logEntry.stack = stack;
  }
  
  return JSON.stringify(logEntry);
});

// Define log levels
const logLevels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
  verbose: 5,
  silly: 6
};

// Define log colors
// const logColors = {
//   error: 'red',
//   warn: 'yellow',
//   info: 'green',
//   http: 'magenta',
//   debug: 'blue',
//   verbose: 'cyan',
//   silly: 'white'
// };

// // Add colors to winston
// winston.addColors(logColors);

// Create the logger
const logger = createLogger({
  levels: logLevels,
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    errors({ stack: true }),
    metadata({ fillExcept: ['message', 'level', 'timestamp', 'label'] }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
  ),
  defaultMeta: { service: 'prediction-market-api' },
  // transports: [
  //   // Console transport
  //   new transports.Console({
  //     format: combine(
  //       colorize({ all: true }),
  //       timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  //       consoleFormat
  //     )
  //   }),
    
  //   // Daily rotate file transport for all logs
  //   new DailyRotateFile({
  //     filename: join(logDir, 'application-%DATE%.log'),
  //     datePattern: 'YYYY-MM-DD',
  //     zippedArchive: true,
  //     maxSize: '20m',
  //     maxFiles: '14d',
  //     format: combine(
  //       timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  //       fileFormat
  //     )
  //   }),
    
  //   // Daily rotate file transport for error logs
  //   new DailyRotateFile({
  //     filename: join(logDir, 'error-%DATE%.log'),
  //     datePattern: 'YYYY-MM-DD',
  //     zippedArchive: true,
  //     maxSize: '20m',
  //     maxFiles: '30d',
  //     level: 'error',
  //     format: combine(
  //       timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  //       fileFormat
  //     )
  //   }),
    
  //   // Daily rotate file transport for HTTP logs
  //   new DailyRotateFile({
  //     filename: join(logDir, 'http-%DATE%.log'),
  //     datePattern: 'YYYY-MM-DD',
  //     zippedArchive: true,
  //     maxSize: '20m',
  //     maxFiles: '7d',
  //     level: 'http',
  //     format: combine(
  //       timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  //       fileFormat
  //     )
  //   })
  // ],
  exceptionHandlers: [
    new transports.File({ 
      filename: join(logDir, 'exceptions.log'),
      format: combine(
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        json()
      )
    })
  ],
  rejectionHandlers: [
    new transports.File({ 
      filename: join(logDir, 'rejections.log'),
      format: combine(
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        json()
      )
    })
  ],
  exitOnError: false
});

// Create a stream for Morgan HTTP logging
export const stream = {
  write: (message: string) => {
    logger.http(message.trim());
  }
};

// Custom logger methods with request context
export const createRequestLogger = (req: any) => {
  const requestId = req.id || 'unknown';
  const userId = req.user?.userId || 'anonymous';
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  
  return {
    error: (message: string, meta?: any) => {
      logger.error(message, { 
        requestId, 
        userId, 
        ip, 
        url: req.originalUrl, 
        method: req.method,
        ...meta 
      });
    },
    warn: (message: string, meta?: any) => {
      logger.warn(message, { 
        requestId, 
        userId, 
        ip, 
        url: req.originalUrl, 
        method: req.method,
        ...meta 
      });
    },
    info: (message: string, meta?: any) => {
      logger.info(message, { 
        requestId, 
        userId, 
        ip, 
        url: req.originalUrl, 
        method: req.method,
        ...meta 
      });
    },
    http: (message: string, meta?: any) => {
      logger.http(message, { 
        requestId, 
        userId, 
        ip, 
        url: req.originalUrl, 
        method: req.method,
        ...meta 
      });
    },
    debug: (message: string, meta?: any) => {
      logger.debug(message, { 
        requestId, 
        userId, 
        ip, 
        url: req.originalUrl, 
        method: req.method,
        ...meta 
      });
    },
    verbose: (message: string, meta?: any) => {
      logger.verbose(message, { 
        requestId, 
        userId, 
        ip, 
        url: req.originalUrl, 
        method: req.method,
        ...meta 
      });
    }
  };
};

// Database logger specifically for Sequelize
export const databaseLogger = {
  error: (message: string, meta?: any) => {
    logger.error(`DATABASE: ${message}`, { ...meta, component: 'database' });
  },
  warn: (message: string, meta?: any) => {
    logger.warn(`DATABASE: ${message}`, { ...meta, component: 'database' });
  },
  info: (message: string, meta?: any) => {
    logger.info(`DATABASE: ${message}`, { ...meta, component: 'database' });
  },
  debug: (message: string, meta?: any) => {
    logger.debug(`DATABASE: ${message}`, { ...meta, component: 'database' });
  }
};

// Redis logger specifically for Redis operations
export const redisLogger = {
  error: (message: string, meta?: any) => {
    logger.error(`REDIS: ${message}`, { ...meta, component: 'redis' });
  },
  warn: (message: string, meta?: any) => {
    logger.warn(`REDIS: ${message}`, { ...meta, component: 'redis' });
  },
  info: (message: string, meta?: any) => {
    logger.info(`REDIS: ${message}`, { ...meta, component: 'redis' });
  },
  debug: (message: string, meta?: any) => {
    logger.debug(`REDIS: ${message}`, { ...meta, component: 'redis' });
  }
};

// Trading engine logger
export const tradingLogger = {
  error: (message: string, meta?: any) => {
    logger.error(`TRADING: ${message}`, { ...meta, component: 'trading' });
  },
  warn: (message: string, meta?: any) => {
    logger.warn(`TRADING: ${message}`, { ...meta, component: 'trading' });
  },
  info: (message: string, meta?: any) => {
    logger.info(`TRADING: ${message}`, { ...meta, component: 'trading' });
  },
  debug: (message: string, meta?: any) => {
    logger.debug(`TRADING: ${message}`, { ...meta, component: 'trading' });
  }
};

// Authentication logger
export const authLogger = {
  error: (message: string, meta?: any) => {
    logger.error(`AUTH: ${message}`, { ...meta, component: 'auth' });
  },
  warn: (message: string, meta?: any) => {
    logger.warn(`AUTH: ${message}`, { ...meta, component: 'auth' });
  },
  info: (message: string, meta?: any) => {
    logger.info(`AUTH: ${message}`, { ...meta, component: 'auth' });
  },
  debug: (message: string, meta?: any) => {
    logger.debug(`AUTH: ${message}`, { ...meta, component: 'auth' });
  }
};

// Performance logger for tracking response times
export const performanceLogger = {
  track: (operation: string, startTime: number, meta?: any) => {
    const duration = Date.now() - startTime;
    logger.info(`PERFORMANCE: ${operation} completed in ${duration}ms`, { 
      ...meta, 
      component: 'performance',
      operation,
      duration 
    });
    
    if (duration > 1000) {
      logger.warn(`PERFORMANCE: ${operation} took ${duration}ms (slow)`, { 
        ...meta, 
        component: 'performance',
        operation,
        duration 
      });
    }
  }
};

// Export the main logger instance
export { logger };