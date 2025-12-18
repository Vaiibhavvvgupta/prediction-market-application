import express, { Router } from 'express';
import UserController from '../../components/controllers/user/userController';
import UserValidator from '../../components/validators/user/userValidator';
import { validateRequest } from '../../middleware/validation';
import { auth  } from '../../middleware/auth';

/**
 * @constant {express.Router}
 */
const router: Router = Router();

router.get("/",auth, UserValidator.getProfile(),validateRequest, UserController.getProfile);
router.get("/balance",auth, UserValidator.getBalance(),validateRequest, UserController.getBalance);
router.get(
  "/positions",
  auth,
  UserValidator.getPositions(),
  validateRequest,
  UserController.getPositions
);







export default router;