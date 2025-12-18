import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { User } from '../../../model';
import { logger } from '../../../utils/logger';

export class TwoFactorService {
  public async enableTwoFactor(userId: number): Promise<{ secret: string; qrCode: string }> {
    try {
      // Generate secret
      const secret = speakeasy.generateSecret({
        name: `Prediction Market (${userId})`,
        issuer: 'Prediction Market'
      });

      // await User.update(
      //   { twoFactorEnabled: true, twoFactorSecret: secret.base32 },
      //   { where: { id: userId } }
      // );

      // Generate QR code
      const qrCode = await QRCode.toDataURL(secret.otpauth_url || '');

      return {
        secret: secret.base32,
        qrCode
      };
    } catch (error) {
      logger.error('2FA enable error:', error);
      throw error;
    }
  }

  public async verifyTwoFactorCode(secret: string, code: string): Promise<boolean> {
    try {
      return speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token: code,
        window: 1 // Allow 30 seconds before and after
      });
    } catch (error) {
      logger.error('2FA verification error:', error);
      return false;
    }
  }

  public async disableTwoFactor(userId: number): Promise<void> {
    try {
      await User.update(
        { twoFactorEnabled: false, twoFactorSecret: null },
        { where: { id: userId } }
      );
    } catch (error) {
      logger.error('2FA disable error:', error);
      throw error;
    }
  }

  public async confirmTwoFactor(userId: number, secret: string, code: string): Promise<boolean> {
    try {
      const isValid = await this.verifyTwoFactorCode(secret, code);
      
      if (isValid) {
        await User.update(
          { twoFactorEnabled: true, twoFactorSecret: secret },
          { where: { id: userId } }
        );
        return true;
      }
      
      return false;
    } catch (error) {
      logger.error('2FA confirmation error:', error);
      return false;
    }
  }
}

export default new TwoFactorService();