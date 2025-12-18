import { Request, Response, NextFunction } from 'express';
import { verifyJWT } from '../utils/jwt';
import { Session } from '../model';
import { logger } from '../utils/logger';
import { Roles } from '../model/user';
import { Op } from 'sequelize';

export const auth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
      return;
    }

    // Verify token
    const decoded = verifyJWT(token);

    // Check if session is valid
    const session = await Session.findOne({
      where: {
        userId: decoded.userId,
        token,
        isRevoked: false,
        expiresAt: { [Op.gt]: new Date()  }
      }
    });

    if (!session) {
      res.status(401).json({ success: false, message: 'Invalid or expired token.' });
      return;
    }

    // Add user and token to request
    (req as any).user = decoded;
    (req as any).body.userId = decoded.userId;
    (req as any).token = token;

    next();
  } catch (error) {
    logger.error('Auth middleware error:', error);
    res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

export const optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (token) {
      const decoded = verifyJWT(token);

      const session = await Session.findOne({
        where: {
          userId: decoded.userId,
          token,
          isRevoked: false,
          expiresAt: { [Op.gt]: new Date() }
        }
      });

      if (session) {
        (req as any).user = decoded;
        (req as any).token = token;
      }
    }else{
        res.status(404).json({
          success: false,
          message: 'Token required',
        });

    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};


export const adminAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (token) {
      const decoded = verifyJWT(token);

      const session = await Session.findOne({
        where: {
          userId: decoded.userId,
          token,
          isRevoked: false,
          expiresAt: { [Op.gt]: new Date() }
        }
      });

      
      if (session) {
        (req as any).user = decoded.userId;
        (req as any).token = token;
        (req as any).role = decoded.role;
      }

      if ((req as any).role === Roles.USER) {
        res.status(400).json({
          success: false,
          message: 'Unauthorized',
        });
      }

    }else{
        res.status(404).json({
          success: false,
          message: 'Token required',
        });
    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};


export const superAdminAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (token) {
      const decoded = verifyJWT(token);

      const session = await Session.findOne({
        where: {
          userId: decoded.userId,
          token,
          isRevoked: false,
          expiresAt: { [Op.gt]: new Date() }
        }
      });

      
      if (session) {
        (req as any).user = decoded.userId;
        (req as any).token = token;
        (req as any).role = decoded.role;
      }

      if ((req as any).role !== Roles.SuperAdmin) {
        res.status(400).json({
          success: false,
          message: 'Unauthorized',
        });
      }

    }else{
        res.status(404).json({
          success: false,
          message: 'Token required',
        });
    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};