import { Request, Response } from 'express';
import AdminService from '../../services/admin/adminService';
import { logger as adminLogger } from '../../../utils/logger';

export class AdminController {
  public async createCategory(req: Request, res: Response): Promise<void> {
    try {
      const categoryData = req.body;
      const createdBy = (req as any).user;

      const category = await AdminService.createCategory(categoryData, createdBy);

      res.status(201).json({
        success: true,
        message: 'Category created successfully',
        data: category
      });
    } catch (error: any) {
      adminLogger.error('Create category error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to create category'
      });
    }
  }

  public async updateCategory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updatedBy = (req as any).user;

      const category = await AdminService.updateCategory(parseInt(id), updates, updatedBy);

      res.json({
        success: true,
        message: 'Category updated successfully',
        data: category
      });
    } catch (error: any) {
      adminLogger.error('Update category error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to update category'
      });
    }
  }
  
  public async deleteCategory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const deletedBy = (req as any).user;

      await AdminService.deleteCategory(parseInt(id), deletedBy);

      res.json({
        success: true,
        message: 'Category deleted successfully'
      });
    } catch (error: any) {
      adminLogger.error('Delete category error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to delete category'
      });
    }
  }

  public async bulkCreateCategories(req: Request, res: Response): Promise<void> {
    try {
      const { categories } = req.body;
      const createdBy = (req as any).user;

      const result = await AdminService.bulkCreateCategories(categories, createdBy);

      res.status(201).json({
        success: true,
        message: 'Categories imported successfully',
        data: result
      });
    } catch (error: any) {
      adminLogger.error('Bulk create categories error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to import categories'
      });
    }
  }

   public async createQuestionGroup(req: Request, res: Response): Promise<void> {
    try {
      const questionGroupData = req.body;
      const createdBy = (req as any).user;

      const questionGroup = await AdminService.createQuestionGroup(questionGroupData, createdBy);

      res.status(201).json({
        success: true,
        message: 'Question group created successfully',
        data: questionGroup
      });
    } catch (error: any) {
      adminLogger.error('Create question group error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to create question group'
      });
    }
  }

  public async updateQuestionGroup(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updatedBy = (req as any).user;

      const questionGroup = await AdminService.updateQuestionGroup(parseInt(id), updates, updatedBy);

      res.json({
        success: true,
        message: 'Question group updated successfully',
        data: questionGroup
      });
    } catch (error: any) {
      adminLogger.error('Update question group error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to update question group'
      });
    }
  }
    public async deleteQuestionGroup(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const deletedBy = (req as any).user;

      await AdminService.deleteQuestionGroup(parseInt(id), deletedBy);

      res.json({
        success: true,
        message: 'Question group deleted successfully'
      });
    } catch (error: any) {
      adminLogger.error('Delete question group error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to delete question group'
      });
    }
  }

    public async createQuestion(req: Request, res: Response): Promise<void> {
    try {
      const questionData = req.body;
      const {initialLiquidity} =  req.body;
      const createdBy = (req as any).user;

      const question = await AdminService.createQuestion(questionData, createdBy , initialLiquidity);

      res.status(201).json({
        success: true,
        message: 'Question created successfully',
        data: question
      });
    } catch (error: any) {
      adminLogger.error('Create question error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to create question'
      });
    }
  }

  public async updateQuestion(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updatedBy = (req as any).user;

      const question = await AdminService.updateQuestion(parseInt(id), updates, updatedBy);

      res.json({
        success: true,
        message: 'Question updated successfully',
        data: question
      });
    } catch (error: any) {
      adminLogger.error('Update question error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to update question'
      });
    }
  }

    public async updateQuestionStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const updatedBy = (req as any).user;

      const question = await AdminService.updateQuestionStatus(parseInt(id), status, updatedBy);

      res.json({
        success: true,
        message: `Question status updated to ${status} successfully`,
        data: question
      });
    } catch (error: any) {
      adminLogger.error('Update question status error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to update question status'
      });
    }
  }

  // public async resolveQuestion(req: Request, res: Response): Promise<void> {
  //   try {
  //     const { id } = req.params;
  //     const { correctAnswer, resolutionSource } = req.body;
  //     const resolvedBy = (req as any).user.userId;

  //     const question = await AdminService.resolveQuestion(parseInt(id), correctAnswer, resolutionSource, resolvedBy);

  //     res.json({
  //       success: true,
  //       message: 'Question resolved successfully',
  //       data: question
  //     });
  //   } catch (error: any) {
  //     adminLogger.error('Resolve question error:', error);
  //     res.status(400).json({
  //       success: false,
  //       message: error.message || 'Failed to resolve question'
  //     });
  //   }
  // }

  public async bulkCreateQuestions(req: Request, res: Response): Promise<void> {
    try {
      const { questions } = req.body;
      const createdBy = (req as any).user;

      const result = await AdminService.bulkCreateQuestions(questions, createdBy);

      res.status(201).json({
        success: true,
        message: 'Questions imported successfully',
        data: result
      });
    } catch (error: any) {
      adminLogger.error('Bulk create questions error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to import questions'
      });
    }
  }

  public async createOption(req: Request, res: Response): Promise<void> {
    try {
      const { questionId } = req.params;
      const { optionContent } = req.body;
      const createdBy = (req as any).user;

      const option = await AdminService.createOption(parseInt(questionId), optionContent, createdBy);

      res.status(201).json({
        success: true,
        message: 'Option created successfully',
        data: option
      });
    } catch (error: any) {
      adminLogger.error('Create option error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to create option'
      });
    }
  }

  public async updateOption(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updatedBy = (req as any).user;

      const option = await AdminService.updateOption(parseInt(id), updates, updatedBy);

      res.json({
        success: true,
        message: 'Option updated successfully',
        data: option
      });
    } catch (error: any) {
      adminLogger.error('Update option error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to update option'
      });
    }
  }

  public async deleteOption(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const deletedBy = (req as any).user;

      await AdminService.deleteOption(parseInt(id), deletedBy);

      res.json({
        success: true,
        message: 'Option deleted successfully'
      });
    } catch (error: any) {
      adminLogger.error('Delete option error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to delete option'
      });
    }
  }

}

export default new AdminController();