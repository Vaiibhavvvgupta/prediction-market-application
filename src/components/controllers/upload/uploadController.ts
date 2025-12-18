import { Request, Response } from 'express';
import { generateImageUrl, deleteImage, getImageInfo } from '../../../utils/storage';
import { logger } from '../../../utils/logger';
import path from 'path';

export class UploadController {
  // Upload single image
  public async uploadImage(req: Request, res: Response): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
        return;
      }

      const imageUrl = generateImageUrl(req, req.file.filename);
      const fileInfo = await getImageInfo(req.file.filename);

      logger.info('Image uploaded successfully', {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: fileInfo.size,
        mimeType: req.file.mimetype
      });

      res.status(201).json({
        success: true,
        message: 'Image uploaded successfully',
        data: {
          url: imageUrl,
          filename: req.file.filename,
          originalName: req.file.originalname,
          size: fileInfo.size,
          mimeType: req.file.mimetype,
          uploadedAt: new Date().toISOString()
        }
      });
    } catch (error: any) {
      logger.error('Image upload error:', error);
      
      // Clean up uploaded file if error occurs
      if (req.file) {
        try {
          await deleteImage(req.file.filename);
        } catch (deleteError) {
          logger.error('Error cleaning up uploaded file:', deleteError);
        }
      }
      
      res.status(500).json({
        success: false,
        message: 'Failed to upload image',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Upload multiple images
  public async uploadMultipleImages(req: Request, res: Response): Promise<void> {
    try {
      if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
        res.status(400).json({
          success: false,
          message: 'No files uploaded'
        });
        return;
      }

      const files = req.files as Express.Multer.File[];
      const uploadResults = [];

      for (const file of files) {
        const imageUrl = generateImageUrl(req, file.filename);
        const fileInfo = await getImageInfo(file.filename);

        uploadResults.push({
          url: imageUrl,
          filename: file.filename,
          originalName: file.originalname,
          size: fileInfo.size,
          mimeType: file.mimetype,
          uploadedAt: new Date().toISOString()
        });

        logger.info('Image uploaded successfully', {
          filename: file.filename,
          originalName: file.originalname,
          size: fileInfo.size,
          mimeType: file.mimetype
        });
      }

      res.status(201).json({
        success: true,
        message: 'Images uploaded successfully',
        data: uploadResults
      });
    } catch (error: any) {
      logger.error('Multiple images upload error:', error);
      
      // Clean up uploaded files if error occurs
      if (req.files) {
        const files = req.files as Express.Multer.File[];
        for (const file of files) {
          try {
            await deleteImage(file.filename);
          } catch (deleteError) {
            logger.error('Error cleaning up uploaded file:', deleteError);
          }
        }
      }
      
      res.status(500).json({
        success: false,
        message: 'Failed to upload images',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Delete uploaded image
  public async deleteImage(req: Request, res: Response): Promise<void> {
    try {
      const { filename } = req.params;

      if (!filename) {
        res.status(400).json({
          success: false,
          message: 'Filename is required'
        });
        return;
      }

      // Check if file exists
      const exists = await require('../../utils/storage').imageExists(filename);
      if (!exists) {
        res.status(404).json({
          success: false,
          message: 'Image not found'
        });
        return;
      }

      await deleteImage(filename);

      logger.info('Image deleted successfully', { filename });

      res.json({
        success: true,
        message: 'Image deleted successfully'
      });
    } catch (error: any) {
      logger.error('Image deletion error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete image',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get image information
  public async getImageInfo(req: Request, res: Response): Promise<void> {
    try {
      const { filename } = req.params;

      if (!filename) {
        res.status(400).json({
          success: false,
          message: 'Filename is required'
        });
        return;
      }

      // Check if file exists
      const exists = await require('../../utils/storage').imageExists(filename);
      if (!exists) {
        res.status(404).json({
          success: false,
          message: 'Image not found'
        });
        return;
      }

      const fileInfo = await getImageInfo(filename);
      const imageUrl = generateImageUrl(req, filename);

      res.json({
        success: true,
        data: {
          url: imageUrl,
          filename,
          size: fileInfo.size,
          createdAt: fileInfo.birthtime,
          modifiedAt: fileInfo.mtime,
          isFile: fileInfo.isFile(),
          isDirectory: fileInfo.isDirectory()
        }
      });
    } catch (error: any) {
      logger.error('Get image info error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get image information',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // List all uploaded images (for admin purposes)
  public async listImages(req: Request, res: Response): Promise<void> {
    try {
      const fs = require('fs').promises;
      const path = require('path');
      
      const uploadDir = 'uploads/images';
      const files = await fs.readdir(uploadDir);
      
      const imageList = [];
      
      for (const file of files) {
        try {
          const filePath = path.join(uploadDir, file);
          const stats = await fs.stat(filePath);
          
          if (stats.isFile()) {
            const imageUrl = generateImageUrl(req, file);
            
            imageList.push({
              filename: file,
              url: imageUrl,
              size: stats.size,
              uploadedAt: stats.birthtime,
              modifiedAt: stats.mtime
            });
          }
        } catch (error) {
          logger.error(`Error processing file ${file}:`, error);
        }
      }
      
      res.json({
        success: true,
        data: imageList
      });
    } catch (error: any) {
      logger.error('List images error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to list images',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

export default new UploadController();