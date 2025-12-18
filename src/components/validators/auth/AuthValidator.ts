import { body } from 'express-validator';
import { Request } from 'express';
import { User } from '../../../model';

export class AuthValidator {
  private static instance: AuthValidator;

  public static getInstance(): AuthValidator {
    if (!AuthValidator.instance) {
      AuthValidator.instance = new AuthValidator();
    }
    return AuthValidator.instance;
  }

  public register() {
    return [
      body('email')
        .exists().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email')
        .custom(async (email: any) => {
          const existingUser = await User.findOne({ where: { email } });
          if (existingUser) {
            throw new Error('Email already in use');
          }
        }),
      body('password')
        .exists().withMessage('Password is required')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
      body('phone')
        .optional()
        .isMobilePhone('any').withMessage('Please provide a valid phone number')
        .custom(async (phone) => {
          if (phone) {
            const existingUser = await User.findOne({ where: { phone } });
            if (existingUser) {
              throw new Error('Phone number already in use');
            }
          }
        })
    ];
  }

  public login() {
    return [
      body('email')
        .exists().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email'),
      body('password')
        .exists().withMessage('Password is required')
        .notEmpty().withMessage('Password cannot be empty')
    ];
  }

  public updatePassword() {
    return [
      body('currentPassword')
        .exists().withMessage('Current password is required')
        .notEmpty().withMessage('Current password cannot be empty'),
      body('newPassword')
        .exists().withMessage('New password is required')
        .isLength({ min: 8 }).withMessage('New password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
        .custom((value, { req }) => {
          if (value === req.body.currentPassword) {
            throw new Error('New password must be different from current password');
          }
          return true;
        })
    ];
  }

  public requestPasswordReset() {
    return [
      body('email')
        .exists().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail()
    ];
  }

  public resetPassword() {
    return [
      body('token')
        .exists().withMessage('Reset token is required')
        .notEmpty().withMessage('Reset token cannot be empty'),
      body('newPassword')
        .exists().withMessage('New password is required')
        .isLength({ min: 8 }).withMessage('New password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
    ];
  }

  public verifyEmail() {
    return [
      body('token')
        .exists().withMessage('Verification token is required')
        .notEmpty().withMessage('Verification token cannot be empty')
    ];
  }

  public twoFactor() {
    return [
      body('code')
        .exists().withMessage('2FA code is required')
        .isLength({ min: 6, max: 6 }).withMessage('2FA code must be 6 digits')
        .isNumeric().withMessage('2FA code must be numeric')
    ];
  }

  public googleAuth() {
    return [
      body('idToken')
        .exists().withMessage('Google ID token is required')
        .notEmpty().withMessage('Google ID token cannot be empty')
    ];
  }
}

export default AuthValidator.getInstance();