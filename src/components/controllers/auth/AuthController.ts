import { Request, Response } from 'express';
import AuthService from '../../services/auth/AuthService';
import TwoFactorService from '../../services/auth/TwoFactorService';
import { logger } from '../../../utils/logger';

export class AuthController {
  public async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, phone } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress || '';
      const userAgent = req.get('User-Agent') || '';

      const result = await AuthService.register(
        { email, password, phone },
        ipAddress,
        userAgent
      );

      res.status(201).json({
        success: true,
        message: 'Registration successful. Please check your email for verification.',
        data: result
      });
    } catch (error: any) {
      logger.error('Registration error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Registration failed'
      });
    }
  }

  public async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress || '';
      const userAgent = req.get('User-Agent') || '';

      const result = await AuthService.login(
        { email, password },
        ipAddress,
        userAgent
      );

      if (result.requires2FA) {
        res.json({
          success: true,
          message: '2FA verification required',
          requires2FA: true,
          token: result.token
        });
      } else {
        res.json({
          success: true,
          message: 'Login successful',
          data: result
        });
      }
    } catch (error: any) {
      logger.error('Login error:', error);
      res.status(401).json({
        success: false,
        message: error.message || 'Login failed'
      });
    }
  }

  public async verifyTwoFactor(req: Request, res: Response): Promise<void> {
    try {
      const { code, token } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress || '';
      const userAgent = req.get('User-Agent') || '';

      // Extract user ID from token
      const decoded = (req as any).user;
      const userId = decoded.userId;

      const result = await AuthService.verifyTwoFactor(
        userId,
        code,
        token,
        ipAddress,
        userAgent
      );

      res.json({
        success: true,
        message: '2FA verification successful',
        data: result
      });
    } catch (error: any) {
      logger.error('2FA verification error:', error);
      res.status(401).json({
        success: false,
        message: error.message || '2FA verification failed'
      });
    }
  }

  public async updatePassword(req: Request, res: Response): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = (req as any).user.userId;
      const ipAddress = req.ip || req.connection.remoteAddress || '';
      const userAgent = req.get('User-Agent') || '';

      await AuthService.updatePassword(
        userId,
        currentPassword,
        newPassword,
        ipAddress,
        userAgent
      );

      res.json({
        success: true,
        message: 'Password updated successfully'
      });
    } catch (error: any) {
      logger.error('Password update error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Password update failed'
      });
    }
  }

  public async requestPasswordReset(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      await AuthService.requestPasswordReset(email);

      res.json({
        success: true,
        message: 'If the email exists, a password reset link has been sent'
      });
    } catch (error: any) {
      logger.error('Password reset request error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Password reset request failed'
      });
    }
  }

  public async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, newPassword } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress || '';
      const userAgent = req.get('User-Agent') || '';

      await AuthService.resetPassword(
        token,
        newPassword,
        ipAddress,
        userAgent
      );

      res.json({
        success: true,
        message: 'Password reset successfully'
      });
    } catch (error: any) {
      logger.error('Password reset error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Password reset failed'
      });
    }
  }

  public async verifyEmail(req: Request, res: Response): Promise<void> {
    try {
      const { token } = req.body;

      await AuthService.verifyEmail(token);

      res.json({
        success: true,
        message: 'Email verified successfully'
      });
    } catch (error: any) {
      logger.error('Email verification error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Email verification failed'
      });
    }
  }

  public async logout(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const token = (req as any).token;

      await AuthService.logout(userId, token);

      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error: any) {
      logger.error('Logout error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Logout failed'
      });
    }
  }

  public async googleAuth(req: Request, res: Response): Promise<void> {
    try {
      const { idToken } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress || '';
      const userAgent = req.get('User-Agent') || '';

      const result = await AuthService.googleAuth(
        idToken,
        ipAddress,
        userAgent
      );

      if (result.requires2FA) {
        res.json({
          success: true,
          message: '2FA verification required',
          requires2FA: true,
          token: result.token
        });
      } else {
        res.json({
          success: true,
          message: 'Google authentication successful',
          data: result
        });
      }
    } catch (error: any) {
      logger.error('Google auth error:', error);
      res.status(401).json({
        success: false,
        message: error.message || 'Google authentication failed'
      });
    }
  }

  public async enableTwoFactor(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;

      const result = await TwoFactorService.enableTwoFactor(userId);

      res.json({
        success: true,
        message: '2FA setup initiated',
        data: result
      });
    } catch (error: any) {
      logger.error('2FA enable error:', error);
      res.status(400).json({
        success: false,
        message: error.message || '2FA enable failed'
      });
    }
  }

  public async confirmTwoFactor(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;
      const { secret, code } = req.body;

      const isValid = await TwoFactorService.confirmTwoFactor(userId, secret, code);

      if (isValid) {
        res.json({
          success: true,
          message: '2FA enabled successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Invalid 2FA code'
        });
      }
    } catch (error: any) {
      logger.error('2FA confirmation error:', error);
      res.status(400).json({
        success: false,
        message: error.message || '2FA confirmation failed'
      });
    }
  }

  public async disableTwoFactor(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;

      await TwoFactorService.disableTwoFactor(userId);

      res.json({
        success: true,
        message: '2FA disabled successfully'
      });
    } catch (error: any) {
      logger.error('2FA disable error:', error);
      res.status(400).json({
        success: false,
        message: error.message || '2FA disable failed'
      });
    }
  }
}

export default new AuthController();