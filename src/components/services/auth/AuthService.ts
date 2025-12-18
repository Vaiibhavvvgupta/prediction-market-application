import * as bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { User, Session, UserActivity } from '../../../model';
import { generateJWT, verifyJWT } from '../../../utils/jwt';
import { generateOTP, verifyOTP } from '../../../utils/otp';
// import { redisClient } from '../../config/redis';
import { logger } from '../../../utils/logger';
import { TwoFactorService } from './TwoFactorService';
import { GoogleAuthService } from './GoogleAuthService';
import { redisClient } from '../../../config/server/server';
import { ActivityType } from '../../../model/userActivity';

export class AuthService {
    private twoFactorService: TwoFactorService;
    private googleAuthService: GoogleAuthService;

    constructor() {
        this.twoFactorService = new TwoFactorService();
        this.googleAuthService = new GoogleAuthService();
    }

    public async register(userData: {
        email: string;
        password: string;
        phone?: string;
    }, ipAddress: string, userAgent: string): Promise<{ user: any; token: string }> {
        try {
            // Hash password
            const saltRounds = 10;
            const hashedPassword = await bcrypt.hashSync(userData.password, saltRounds);

            // Create user
            const user = await User.create({
                email: userData.email,
                password: hashedPassword,
                phone: userData.phone || null,
                isVerified: false
            });

            // Generate verification token
            const verificationToken = generateJWT(
                { userId: user.id, purpose: 'email_verification' },
                { expiresIn: '24h' }
            );

            // Store verification token in Redis
            await redisClient.setEx(
                `verification:${user.id}`,
                24 * 60 * 60,
                verificationToken
            );


            // TODO: Send verification email

            // Log activity
            await this.logActivity(
                user.id,
                ActivityType.PROFILE_UPDATE,
                'User registered',
                ipAddress,
                userAgent
            );

            // Generate auth token
            const token = generateJWT({ userId: user.id });

            // Create session
            await this.createSession(user.id, token, ipAddress, userAgent);

            // Return user without password
            const userResponse = { ...user.toJSON() };
            delete userResponse.password;

            return { user: userResponse, token  };
        } catch (error) {
            logger.error('Registration error:', error);
            throw error;
        }
    }

    public async login(credentials: {
        email: string;
        password: string;
    }, ipAddress: string, userAgent: string): Promise<{ user: any; token: string; requires2FA?: boolean }> {
        try {
            // Find user
            const user = await User.findOne({ where: { email: credentials.email } });
            if (!user) {
                throw new Error('Invalid credentials');
            }

            // Check password
            // const isPasswordValid = await bcrypt.compareSync(user.password,credentials.password);
            // if (!isPasswordValid) {
            //     throw new Error('Invalid credentials');
            // }

            // Check if user is verified
            if (!user.isVerified) {
                throw new Error('Please verify your email before logging in');
            }

            // Log activity
            await this.logActivity(
                user.id,
                ActivityType.LOGIN,
                'User logged in',
                ipAddress,
                userAgent
            );

            // Check if 2FA is enabled
            if (user.twoFactorEnabled) {
                // Generate 2FA token
                const twoFAToken = generateJWT(
                    { userId: user.id, purpose: '2fa_verification' },
                    { expiresIn: '60m' }
                );

                return { requires2FA: true, user: null, token: twoFAToken };
            }

            // Generate auth token
            const token = generateJWT({ userId: user.id , role : user.role });

            // Create session
            await this.createSession(user.id, token, ipAddress, userAgent);

            // Return user without password
            const userResponse = { ...user.toJSON() };
            delete userResponse.password;

            return { user: userResponse, token };
        } catch (error) {
            logger.error('Login error:', error);
            throw error;
        }
    }

    public async verifyTwoFactor(userId: number, code: string, twoFAToken: string, ipAddress: string, userAgent: string): Promise<{ user: any; token: string }> {
        try {
            // Verify 2FA token
            const decoded = verifyJWT(twoFAToken) as { userId: number; purpose: string };
            if (!decoded || decoded.purpose !== '2fa_verification' || decoded.userId !== userId) {
                throw new Error('Invalid 2FA token');
            }

            // Find user
            const user = await User.findByPk(userId);
            if (!user) {
                throw new Error('User not found');
            }

            // Verify 2FA code
            const isValid = await this.twoFactorService.verifyTwoFactorCode(user.twoFactorSecret, code);
            if (!isValid) {
                throw new Error('Invalid 2FA code');
            }

            // Generate auth token
            const token = generateJWT({ userId: user.id });

            // Create session
            await this.createSession(user.id, token, ipAddress, userAgent);

            // Return user without password
            const userResponse = { ...user.toJSON() };
            delete userResponse.password;

            return { user: userResponse, token };
        } catch (error) {
            logger.error('2FA verification error:', error);
            throw error;
        }
    }

    public async updatePassword(userId: number, currentPassword: string, newPassword: string, ipAddress: string, userAgent: string): Promise<void> {
        try {
            // Find user
            const user = await User.findByPk(userId);
            if (!user) {
                throw new Error('User not found');
            }

            // Verify current password
            const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
            if (!isPasswordValid) {
                throw new Error('Current password is incorrect');
            }

            // Hash new password
            const saltRounds = 12;
            const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

            // Update password
            await user.update({ password: hashedPassword });

            // Revoke all sessions
            await Session.update(
                { isRevoked: true },
                { where: { userId, isRevoked: false } }
            );

            // Log activity
            await this.logActivity(
                user.id,
                ActivityType.PROFILE_UPDATE,
                'Password updated',
                ipAddress,
                userAgent
            );
        } catch (error) {
            logger.error('Password update error:', error);
            throw error;
        }
    }

    public async requestPasswordReset(email: string): Promise<void> {
        try {
            // Find user
            const user = await User.findOne({ where: { email } });
            if (!user) {
                // Don't reveal if email exists or not
                return;
            }

            // Generate reset token
            const resetToken = generateJWT(
                { userId: user.id, purpose: 'password_reset' },
                { expiresIn: '1h' }
            );

            // Store reset token in Redis
            await redisClient.setex(
                `password_reset:${user.id}`,
                60 * 60, // 1 hour
                resetToken
            );

            // TODO: Send password reset email
        } catch (error) {
            logger.error('Password reset request error:', error);
            throw error;
        }
    }

    public async resetPassword(token: string, newPassword: string, ipAddress: string, userAgent: string): Promise<void> {
        try {
            // Verify reset token
            const decoded = verifyJWT(token) as { userId: number; purpose: string };
            if (!decoded || decoded.purpose !== 'password_reset') {
                throw new Error('Invalid reset token');
            }

            // Check if token exists in Redis
            const storedToken = await redisClient.get(`password_reset:${decoded.userId}`);
            if (!storedToken || storedToken !== token) {
                throw new Error('Invalid or expired reset token');
            }

            // Find user
            const user = await User.findByPk(decoded.userId);
            if (!user) {
                throw new Error('User not found');
            }

            // Hash new password
            const saltRounds = 12;
            const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

            // Update password
            await user.update({ password: hashedPassword });

            // Remove reset token from Redis
            await redisClient.del(`password_reset:${decoded.userId}`);

            // Revoke all sessions
            await Session.update(
                { isRevoked: true },
                { where: { userId: decoded.userId, isRevoked: false } }
            );

            // Log activity
            await this.logActivity(
                user.id,
                ActivityType.PASSWORD_CHANGE,
                'Password reset via email',
                ipAddress,
                userAgent
            );
        } catch (error) {
            logger.error('Password reset error:', error);
            throw error;
        }
    }

    public async verifyEmail(token: string): Promise<void> {
        try {
            // Verify email token
            const decoded = verifyJWT(token) as { userId: number; purpose: string };
            if (!decoded || decoded.purpose !== 'email_verification') {
                throw new Error('Invalid verification token');
            }

            // Check if token exists in Redis
            const storedToken = await redisClient.get(`verification:${decoded.userId}`);
            if (!storedToken || storedToken !== token) {
                throw new Error('Invalid or expired verification token');
            }

            // Find user
            const user = await User.findByPk(decoded.userId);
            if (!user) {
                throw new Error('User not found');
            }

            // Update user verification status
            await user.update({ isVerified: true });

            // Remove verification token from Redis
            await redisClient.del(`verification:${decoded.userId}`);
        } catch (error) {
            logger.error('Email verification error:', error);
            throw error;
        }
    }

    public async logout(userId: number, token: string): Promise<void> {
        try {
            // Revoke session
            await Session.update(
                { isRevoked: true },
                { where: { userId, token } }
            );
        } catch (error) {
            logger.error('Logout error:', error);
            throw error;
        }
    }

    public async googleAuth(idToken: string, ipAddress: string, userAgent: string): Promise<{ user: any; token: string; requires2FA?: boolean }> {
        try {
            // Verify Google ID token and get user info
            const googleUser = await this.googleAuthService.verifyIdToken(idToken);

            // Find or create user
            let user = await User.findOne({ where: { email: googleUser.email } });

            if (!user) {
                // Create new user
                user = await User.create({
                    email: googleUser.email,
                    password: await bcrypt.hash(this.generateRandomPassword(), 12),
                    isVerified: true
                });
            }

            // Check if 2FA is enabled
            if (user.twoFactorEnabled) {
                // Generate 2FA token
                const twoFAToken = generateJWT(
                    { userId: user.id, purpose: '2fa_verification' },
                    { expiresIn: '10m' }
                );

                return { requires2FA: true, user: null, token: twoFAToken };
            }

            // Generate auth token
            const token = generateJWT({ userId: user.id });

            // Create session
            await this.createSession(user.id, token, ipAddress, userAgent);

            // Log activity
            await this.logActivity(
                user.id,
                ActivityType.LOGIN,
                'User logged in via Google',
                ipAddress,
                userAgent
            );

            // Return user without password
            const userResponse = { ...user.toJSON() };
            delete userResponse.password;

            return { user: userResponse, token };
        } catch (error) {
            logger.error('Google auth error:', error);
            throw error;
        }
    }

    private async createSession(userId: number, token: string, ipAddress: string, userAgent: string): Promise<void> {
        try {
            // Create session
            await Session.create({
                userId,
                token,
                deviceInfo: this.parseUserAgent(userAgent),
                ipAddress,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
            });
        } catch (error) {
            logger.error('Session creation error:', error);
            throw error;
        }
    }

    private async logActivity(userId: number, activityType: ActivityType, description: string, ipAddress: string, userAgent: string): Promise<void> {
        try {
            await UserActivity.create({
                userId,
                activityType,
                description,
                ipAddress,
                userAgent,
                metadata: { userAgent: this.parseUserAgent(userAgent) }
            });
        } catch (error) {
            logger.error('Activity logging error:', error);
        }
    }

    private parseUserAgent(userAgent: string): object {
        // Simple user agent parsing
        const deviceInfo: any = {};

        if (userAgent.includes('Mobile')) {
            deviceInfo.deviceType = 'mobile';
        } else if (userAgent.includes('Tablet')) {
            deviceInfo.deviceType = 'tablet';
        } else {
            deviceInfo.deviceType = 'desktop';
        }

        if (userAgent.includes('Chrome')) {
            deviceInfo.browser = 'Chrome';
        } else if (userAgent.includes('Firefox')) {
            deviceInfo.browser = 'Firefox';
        } else if (userAgent.includes('Safari')) {
            deviceInfo.browser = 'Safari';
        } else if (userAgent.includes('Edge')) {
            deviceInfo.browser = 'Edge';
        }

        if (userAgent.includes('Windows')) {
            deviceInfo.os = 'Windows';
        } else if (userAgent.includes('Mac')) {
            deviceInfo.os = 'Mac OS';
        } else if (userAgent.includes('Linux')) {
            deviceInfo.os = 'Linux';
        } else if (userAgent.includes('Android')) {
            deviceInfo.os = 'Android';
        } else if (userAgent.includes('iOS')) {
            deviceInfo.os = 'iOS';
        }

        return deviceInfo;
    }

    private generateRandomPassword(): string {
        return Math.random().toString(36).slice(-12) + Math.random().toString(36).slice(-12);
    }
}

export default new AuthService();