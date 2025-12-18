import { Request, Response } from 'express';
import CommonService from '../../services/common/commonService';
import { logger as adminLogger } from '../../../utils/logger';

export class AdminController {
  public async getCategory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const category = await CommonService.getCategory(parseInt(id));

      res.json({
        success: true,
        data: category
      });
    } catch (error: any) {
      adminLogger.error('Get category error:', error);
      res.status(404).json({
        success: false,
        message: error.message || 'Category not found'
      });
    }
  }

  public async listCategories(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const filters = {
        isActive: req.query.isActive ? req.query.isActive === 'true' : undefined,
        search: req.query.search as string
      };

      const result = await CommonService.listCategories(page, limit, filters);

      res.json({
        success: true,
        data: {
          categories: result.categories,
          pagination: {
            page,
            limit,
            total: result.total,
            pages: Math.ceil(result.total / limit)
          }
        }
      });
    } catch (error: any) {
      adminLogger.error('List categories error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to list categories'
      });
    }
  }

    public async getQuestionGroup(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const questionGroup = await CommonService.getQuestionGroup(parseInt(id));

      res.json({
        success: true,
        data: questionGroup
      });
    } catch (error: any) {
      adminLogger.error('Get question group error:', error);
      res.status(404).json({
        success: false,
        message: error.message || 'Question group not found'
      });
    }
  }

  public async listQuestionGroups(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const filters = {
        categoryId: req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined,
        isActive: req.query.isActive ? req.query.isActive === 'true' : undefined,
        search: req.query.search as string
      };

      const result = await CommonService.listQuestionGroups(page, limit, filters);

      res.json({
        success: true,
        data: {
          questionGroups: result.questionGroups,
          pagination: {
            page,
            limit,
            total: result.total,
            pages: Math.ceil(result.total / limit)
          }
        }
      });
    } catch (error: any) {
      adminLogger.error('List question groups error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to list question groups'
      });
    }
  }

  public async getCategoryFull(req: Request, res: Response): Promise<void> {
  try {
    const categoryId = parseInt(req.params.id);
    const userId = req.query.userId ? parseInt(req.query.userId as string) : undefined;

    const data = await CommonService.getCategoryQuestionsFull(categoryId, userId);

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to get category data"
    });
  }
}

    public async getQuestionGroupStats(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const result = await CommonService.getQuestionGroupStats(parseInt(id));

      res.json({
        success: true,
        data: result
      });
    } catch (error: any) {
      adminLogger.error('Get question group stats error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to get question group statistics'
      });
    }
  }
  public async getQuestionById(req: Request, res: Response) {
  try {
    const id = Number(req.params.id);
    const userId = req.query.userId ? Number(req.query.userId) : undefined;

    const data = await CommonService.getQuestionById(id, userId);

    res.json({ success: true, data });
  } catch (err: any) {
    res.status(404).json({ success: false, message: err.message });
  }
}
  

}

export default new AdminController();