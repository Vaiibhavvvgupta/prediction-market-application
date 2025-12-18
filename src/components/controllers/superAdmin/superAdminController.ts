import { Request, Response } from 'express';
import AdminService from '../../services/superAdmin/superAdminService';
import { logger } from '../../../utils/logger';

export class SuperAdminController {
  public async createAdmin(req: Request, res: Response): Promise<void> {
    try {
      const bodyData = req.body;

      const result = await AdminService.createAdmin(bodyData);
       
      res.status(201).json({
        success: true,
        message: 'Admin created successfully',
      });
    } catch (error: any) {
      logger.error('Registration error:', error);
      res.status(400).json({
        success: false,
        message: error.message || 'Registration failed'
      });
    }
  }



}

export default new SuperAdminController();