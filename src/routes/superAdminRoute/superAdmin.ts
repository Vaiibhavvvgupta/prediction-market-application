import express, { Router } from 'express';
import SuperAdminController from '../../components/controllers/superAdmin/superAdminController';
import { superAdminAuth } from '../../middleware/auth';

// const router = express.Router();
/**
 * @constant {express.Router}
 */
const router: Router = Router();


// Protected routes - require authentication
router.post('/create-admin', superAdminAuth, SuperAdminController.createAdmin);


export default router;