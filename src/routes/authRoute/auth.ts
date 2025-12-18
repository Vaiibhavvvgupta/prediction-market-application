import express, { Router } from 'express';
import AuthController from '../../components/controllers/auth/AuthController';
import AuthValidator from '../../components/validators/auth/AuthValidator';
import { validateRequest } from '../../middleware/validation';

import { auth } from '../../middleware/auth';

// const router = express.Router();
/**
 * @constant {express.Router}
 */
const router: Router = Router();

// Public routes
router.post(
    '/register',
    AuthValidator.register(),
      validateRequest,
    AuthController.register
);

router.post(
    '/login',
    AuthValidator.login(),
      validateRequest,
    AuthController.login
);

router.post(
    '/google-login',
    AuthValidator.googleAuth(),
      validateRequest,
    AuthController.googleAuth
);

router.post(
    '/request-password-reset',
    AuthValidator.requestPasswordReset(),
      validateRequest,
    AuthController.requestPasswordReset
);

router.post(
    '/reset-password',
    AuthValidator.resetPassword(),
      validateRequest,
    AuthController.resetPassword
);

router.post(
    '/verify-email',
    AuthValidator.verifyEmail(),
      validateRequest,
    AuthController.verifyEmail
);

router.post(
    '/verify-2fa',
    AuthValidator.twoFactor(),
      validateRequest,
    AuthController.verifyTwoFactor
);

// Protected routes
router.post(
    '/update-password',
    auth,
    AuthValidator.updatePassword(),
      validateRequest,
    AuthController.updatePassword
);

router.post('/logout', auth, AuthController.logout);

router.post('/enable-2fa', auth, AuthController.enableTwoFactor);

router.post(
    '/confirm-2fa',
    auth,
    AuthValidator.twoFactor(),
      validateRequest,
    AuthController.confirmTwoFactor
);

router.post('/disable-2fa', auth, AuthController.disableTwoFactor);

export default router;