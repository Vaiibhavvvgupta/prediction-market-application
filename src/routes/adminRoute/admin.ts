import express, { Router } from 'express';
import AdminController from '../../components/controllers/admin/adminController';
import { AdminValidator } from '../../components/validators';
import { validateRequest } from '../../middleware/validation';
import { auth, adminAuth } from '../../middleware/auth';

/**
 * @constant {express.Router}
 */
const router: Router = Router();

// Category management routes
router.post(
    '/create-category',
    adminAuth,
    AdminValidator.createCategory(),
    validateRequest,
    AdminController.createCategory
);

router.put(
    '/update-category/:id',
    adminAuth,
    AdminValidator.updateCategory(),
    validateRequest,
    AdminController.updateCategory
);

router.delete(
    '/delete-category/:id',
    adminAuth,
    AdminValidator.deleteCategory(),
    validateRequest,
    AdminController.deleteCategory
);

router.post(
    '/bulk-import-categories',
    adminAuth,
    AdminValidator.bulkCreateCategories(),
    validateRequest,
    AdminController.bulkCreateCategories
);

router.post(
    '/create-event',
    adminAuth,
    AdminValidator.createQuestionGroup(),
    validateRequest,
    AdminController.createQuestionGroup
);

router.put(
    'update-event/:id',
    adminAuth,
    AdminValidator.updateQuestionGroup(),
    validateRequest,
    AdminController.updateQuestionGroup
);

router.delete(
    'delete-event/:id',
    adminAuth,
    AdminController.deleteQuestionGroup
);

router.patch(
    '/:id/status',
    adminAuth,
    AdminController.updateQuestionStatus
);

// router.post(
//     '/resolve-question/:id/resolve',
//     adminAuth,
//     AdminValidator.resolveQuestion(),
//     validateRequest,
//     AdminController.resolveQuestion
// );

router.post(
    '/bulk-questions-insert/bulk-import',
    adminAuth,
    AdminValidator.bulkCreateQuestions(),
    validateRequest,
    AdminController.bulkCreateQuestions
);

router.post(
    '/create-question',
    adminAuth,
    AdminValidator.createQuestion(),
    validateRequest,
    AdminController.createQuestion
);

router.put(
    '/update-question/:id',
    adminAuth,
    AdminValidator.updateQuestion(),
    validateRequest,
    AdminController.updateQuestion
);





export default router;