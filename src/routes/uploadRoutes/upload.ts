import express, { Router } from 'express';
import UploadController from '../../components/controllers/upload/uploadController';
import { handleImageUpload, handleMultipleImageUpload, validateImageUpload } from '../../middleware/upload';
import { auth ,adminAuth } from '../../middleware/auth';

// const router = express.Router();
/**
 * @constant {express.Router}
 */
const router: Router = Router();

// Public routes for image upload (if you want them public)
// router.post('/image', handleImageUpload, validateImageUpload, UploadController.uploadImage);
// router.post('/images', handleMultipleImageUpload(5), UploadController.uploadMultipleImages);

// Protected routes - require authentication
router.post('/image', adminAuth, handleImageUpload, validateImageUpload, UploadController.uploadImage);
router.post('/images', auth, handleMultipleImageUpload(5), UploadController.uploadMultipleImages);

// Admin routes for image management
router.delete('/image/:filename', adminAuth, UploadController.deleteImage);
router.get('/image/:filename/info', adminAuth, UploadController.getImageInfo);
router.get('/images', adminAuth, UploadController.listImages);

export default router;