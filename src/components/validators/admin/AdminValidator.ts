import { body, param, query } from 'express-validator';
import Category from '../../../model/category';
import { Op } from 'sequelize';
import Question, { QuestionStatus, QuestionType } from '../../../model/questionModel';
import EventSection from '../../../model/eventSection';
import { Option } from '../../../model';

export class AdminValidator {
    private static instance: AdminValidator;

    public static getInstance(): AdminValidator {
        if (!AdminValidator.instance) {
            AdminValidator.instance = new AdminValidator();
        }
        return AdminValidator.instance;
    }

    public createCategory() {
        return [
            body('name')
                .isLength({ min: 2, max: 100 })
                .withMessage('Name must be between 2 and 100 characters')
                .custom(async (name: string) => {
                    const existingCategory = await Category.findOne({ where: { name } });
                    if (existingCategory) {
                        throw new Error('Category name already exists');
                    }
                    return true;
                }),
            body('description')
                .optional()
                .isLength({ max: 500 })
                .withMessage('Description must be less than 500 characters'),
            body('imageUrl')
                .optional()
                .isString()
                .withMessage('Image URL must be a valid URL')
        ];
    }

    public updateCategory() {
        return [
            param('id')
                .isInt({ min: 1 })
                .withMessage('Valid category ID is required'),
            body('name')
                .optional()
                .isLength({ min: 2, max: 100 })
                .withMessage('Name must be between 2 and 100 characters')
                .custom(async (name: string, { req }) => {
                    const existingCategory = await Category.findOne({
                        where: {
                            name,
                            id: { [Op.ne]: req.params.id }
                        }
                    });
                    if (existingCategory) {
                        throw new Error('Category name already exists');
                    }
                    return true;
                }),
            body('description')
                .optional()
                .isLength({ max: 500 })
                .withMessage('Description must be less than 500 characters'),
            body('imageUrl')
                .optional()
                .isURL()
                .withMessage('Image URL must be a valid URL'),
            body('isActive')
                .optional()
                .isBoolean()
                .withMessage('isActive must be a boolean')
        ];
    }

    public deleteCategory() {
        return [
            param('id')
                .isInt({ min: 1 })
                .withMessage('Valid category ID is required')
        ];
    }

    public bulkCreateCategories() {
        return [
            body('categories')
                .isArray({ min: 1 })
                .withMessage('Categories array is required'),
            body('categories.*.name')
                .isLength({ min: 2, max: 100 })
                .withMessage('Category name must be between 2 and 100 characters'),
            body('categories.*.description')
                .optional()
                .isLength({ max: 500 })
                .withMessage('Description must be less than 500 characters')
        ];
    }

    public createQuestionGroup() {
        return [
            body('categoryId')
                .isInt({ min: 1 })
                .withMessage('Valid category ID is required')
                .custom(async (categoryId: number) => {
                    const category = await Category.findByPk(categoryId);
                    if (!category) {
                        throw new Error('Category not found');
                    }
                    return true;
                }),
            body('name')
                .isLength({ min: 2, max: 200 })
                .withMessage('Name must be between 2 and 200 characters'),
            body('description')
                .optional()
                .isLength({ max: 1000 })
                .withMessage('Description must be less than 1000 characters'),
            body('imageUrl')
                .optional()
                .isURL()
                .withMessage('Image URL must be a valid URL'),
            body('startDate')
                .isISO8601()
                .withMessage('Valid start date is required'),
            body('endDate')
                .isISO8601()
                .withMessage('Valid end date is required')
                .custom((endDate, { req }) => {
                    if (new Date(endDate) <= new Date(req.body.startDate)) {
                        throw new Error('End date must be after start date');
                    }
                    return true;
                }),
            body('metadata')
                .optional()
                .isObject()
                .withMessage('Metadata must be an object')
        ];
    }

    public updateQuestionGroup() {
        return [
            param('id')
                .isInt({ min: 1 })
                .withMessage('Valid question group ID is required'),
            body('name')
                .optional()
                .isLength({ min: 2, max: 200 })
                .withMessage('Name must be between 2 and 200 characters'),
            body('description')
                .optional()
                .isLength({ max: 1000 })
                .withMessage('Description must be less than 1000 characters'),
            body('imageUrl')
                .optional()
                .isURL()
                .withMessage('Image URL must be a valid URL'),
            body('startDate')
                .optional()
                .isISO8601()
                .withMessage('Valid start date is required'),
            body('endDate')
                .optional()
                .isISO8601()
                .withMessage('Valid end date is required')
                .custom((endDate, { req }) => {
                    if (req.body.startDate && new Date(endDate) <= new Date(req.body.startDate)) {
                        throw new Error('End date must be after start date');
                    }
                    return true;
                }),
            body('isActive')
                .optional()
                .isBoolean()
                .withMessage('isActive must be a boolean'),
            body('metadata')
                .optional()
                .isObject()
                .withMessage('Metadata must be an object')
        ];
    }

    public createQuestion() {
        return [
            body('event_section_id')
                .isInt({ min: 1 })
                .withMessage('Valid question group ID is required')
                .custom(async (questionGroupId: number) => {
                    const questionGroup = await EventSection.findByPk(questionGroupId);
                    if (!questionGroup) {
                        throw new Error('Question group not found');
                    }
                    return true;
                }).optional(),
            body('categoryId')
                .isInt({ min: 1 })
                .withMessage('Valid categoryId is required')
                .custom(async (categoryId: number) => {
                    const category = await Category.findByPk(categoryId);
                    if (!category) {
                        throw new Error('Category not found');
                    }
                    return true;
                }),
            body('questionType')
                .isIn(Object.values(QuestionType))
                .withMessage('Valid questionType is required'),
            body('question')
                .isLength({ min: 10, max: 500 })
                .withMessage('Question must be between 10 and 500 characters'),
            body('description')
                .optional()
                .isLength({ max: 2000 })
                .withMessage('Description must be less than 2000 characters'),
            body('options')
                .isArray({ min: 2 })
                .withMessage('At least 2 options are required'),
            // body('options.*')
            //     .isLength({ min: 1, max: 200 })
            //     .withMessage('Each option must be between 1 and 200 characters'),
            body('initialLiquidity')
                .isFloat({ min: 100 })
                .withMessage('initialLiquidity must be at least 100'),
            body('feePercentage'),
            //     .optional()
            //     .isFloat({ min: 0, max: 10 })
            //     .withMessage('Fee percentage must be between 0 and 10'),
            body('endDate').isInt()
                .withMessage('Valid end date is required'),
            body('metadata')
                .optional()
                .isObject()
                .withMessage('Metadata must be an object')
        ];
    }

    public updateQuestion() {
        return [
            param('id')
                .isInt({ min: 1 })
                .withMessage('Valid question ID is required'),
            body('question')
                .optional()
                .isLength({ min: 10, max: 500 })
                .withMessage('Question must be between 10 and 500 characters'),
            body('description')
                .optional()
                .isLength({ max: 2000 })
                .withMessage('Description must be less than 2000 characters'),
            body('options')
                .optional()
                .isArray({ min: 2 })
                .withMessage('At least 2 options are required'),
            body('options.*')
                .optional()
                .isLength({ min: 1, max: 200 })
                .withMessage('Each option must be between 1 and 200 characters'),
            body('endDate')
                .optional()
                .isISO8601()
                .withMessage('Valid end date is required')
                .custom((endDate) => {
                    if (new Date(endDate) <= new Date()) {
                        throw new Error('End date must be in the future');
                    }
                    return true;
                }),
            body('status')
                .optional()
                .isIn(Object.values(QuestionStatus))
                .withMessage('Valid question status is required'),
            body('correctAnswer')
                .optional()
                .isLength({ min: 1, max: 200 })
                .withMessage('Correct answer must be between 1 and 200 characters'),
            body('resolutionSource')
                .optional()
                .isURL()
                .withMessage('Resolution source must be a valid URL'),
            body('metadata')
                .optional()
                .isObject()
                .withMessage('Metadata must be an object')
        ];
    }
    public resolveQuestion() {
        return [
            param('id')
                .isInt({ min: 1 })
                .withMessage('Valid question ID is required'),
            body('correctAnswer')
                .isLength({ min: 1, max: 200 })
                .withMessage('Correct answer is required'),
            body('resolutionSource')
                .isURL()
                .withMessage('Valid resolution source URL is required')
        ];
    }

    public bulkCreateQuestions() {
        return [
            body('questions')
                .isArray({ min: 1 })
                .withMessage('Questions array is required'),
            body('questions.*.event_section_id')
                .isInt({ min: 1 })
                .withMessage('Valid event section id is required').optional(),
            body('questions.*.categories_id')
                .isInt({ min: 1 })
                .withMessage('Valid event categories id is required'),
            body('questions.*.questionType')
                .isIn(Object.values(QuestionType))
                .withMessage('Valid question type is required'),
            body('questions.*.question')
                .isLength({ min: 10, max: 500 })
                .withMessage('Question must be between 10 and 500 characters'),
            body('questions.*.options')
                .isArray({ min: 2 })
                .withMessage('At least 2 options are required'),
            body('questions.*.initialLiquidity')
                .isFloat({ min: 100 })
                .withMessage('Initial liquidity must be at least 100'),
            body('questions.*.endDate')
                .isISO8601()
                .withMessage('Valid end date is required')
        ];
    }

    public createOption() {
        return [
            param('questionId')
                .isInt({ min: 1 })
                .withMessage('Valid question ID is required')
                .custom(async (questionId: number) => {
                    const question = await Question.findByPk(questionId);
                    if (!question) {
                        throw new Error('Question does not exist');
                    }
                    return true;
                }),
            body('optionContent')
                .isString()
                .isLength({ min: 1, max: 255 })
                .withMessage('Option content must be between 1 and 255 characters')
        ];
    }

    public updateOption() {
        return [
            param('id')
                .isInt({ min: 1 })
                .withMessage('Valid option ID is required')
                .custom(async (id: number) => {
                    const option = await Option.findByPk(id);
                    if (!option) {
                        throw new Error('Option does not exist');
                    }
                    return true;
                }),
            body('optionContent')
                .optional()
                .isString()
                .isLength({ min: 1, max: 255 })
                .withMessage('Option content must be between 1 and 255 characters')
        ];
    }

    public deleteOption() {
        return [
            param('id')
                .isInt({ min: 1 })
                .withMessage('Valid option ID is required')
                .custom(async (id: number) => {
                    const option = await Option.findByPk(id);
                    if (!option) {
                        throw new Error('Option does not exist');
                    }
                    return true;
                }),
        ];
    }
}

export default AdminValidator.getInstance();