import { body, param, query } from 'express-validator';
import Category  from '../../../model/category';
import { Op } from 'sequelize';

export class CommonValidator {
  private static instance: CommonValidator;

  public static getInstance(): CommonValidator {
    if (!CommonValidator.instance) {
      CommonValidator.instance = new CommonValidator();
    }
    return CommonValidator.instance;
  }


  public getCategory() {
    return [
      param('id')
        .isInt({ min: 1 })
        .withMessage('Valid category ID is required')
    ];
  }

  public listCategories() {
    return [
      query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
      query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
      query('isActive')
        .optional()
        .isBoolean()
        .withMessage('isActive must be a boolean'),
      query('search')
        .optional()
        .isLength({ min: 2, max: 100 })
        .withMessage('Search term must be between 2 and 100 characters')
    ];
  }

    public listQuestionGroups() {
    return [
      query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
      query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
      query('categoryId')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Valid category ID is required'),
      query('isActive')
        .optional()
        .isBoolean()
        .withMessage('isActive must be a boolean'),
      query('search')
        .optional()
        .isLength({ min: 2, max: 100 })
        .withMessage('Search term must be between 2 and 100 characters')
    ];
  }

  public getCategoryFull() {
  return [
    param("id").isInt({ min: 1 }).withMessage("Valid categoryId required"),
    query("userId").optional().isInt({ min: 1 })
  ];
}

public getQuestionById() {
  return [
    param("id").isInt({ min: 1 }).withMessage("Invalid questionId")
  ];
}

}

export default CommonValidator.getInstance();