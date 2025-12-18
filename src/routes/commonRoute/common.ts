import express, { Router } from 'express';
import CommonController from '../../components/controllers/common/commonContoller';
import {CommonValidator} from '../../components/validators';
import { validateRequest } from '../../middleware/validation';
import { auth ,adminAuth } from '../../middleware/auth';

/**
 * @constant {express.Router}
 */
const router: Router = Router();

router.get(
  '/get-catagory/:id',
  CommonValidator.getCategory(),
  validateRequest,
  CommonController.getCategory
);

router.get(
  '/get-list-category',
  CommonValidator.listCategories(),
  validateRequest,
  CommonController.listCategories
);

router.get(
  'get-event/:id',
  CommonController.getQuestionGroup
);

router.get(
  '/list-events',
  CommonValidator.listQuestionGroups(),
  validateRequest,
  CommonController.listQuestionGroups
);
router.get(
  "/questions-list/:id",
  CommonValidator.getCategoryFull(),
  validateRequest,
  CommonController.getCategoryFull
);
router.get(
  "/question/:id",
  CommonValidator.getQuestionById(),
  validateRequest,
  CommonController.getQuestionById
);





export default router;