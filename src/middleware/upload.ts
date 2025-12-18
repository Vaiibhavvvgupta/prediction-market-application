import { Request, Response, NextFunction } from 'express';
import { upload } from '../utils/storage';
import { logger } from '../utils/logger';
import multer from 'multer';

// Middleware for handling single image upload
export const handleImageUpload = (req: Request, res: Response, next: NextFunction) => {
  const uploadSingle = upload.single('image');

  uploadSingle(req, res, (err: any) => {
    if (err) {
      logger.error('Upload error:', err);
      
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File too large. Maximum size is 5MB.'
          });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({
            success: false,
            message: 'Too many files. Only one file is allowed.'
          });
        }
      }
      
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload failed'
      });
    }
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded. Please select an image file.'
      });
    }
    
    next();
  });
};

// Middleware for handling multiple image uploads (optional)
export const handleMultipleImageUpload = (maxCount: number = 5) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const uploadMultiple = upload.array('images', maxCount);

    uploadMultiple(req, res, (err: any) => {
      if (err) {
        logger.error('Multiple upload error:', err);
        
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
              success: false,
              message: 'File too large. Maximum size is 5MB.'
            });
          }
          if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
              success: false,
              message: `Too many files. Maximum ${maxCount} files are allowed.`
            });
          }
        }
        
        return res.status(400).json({
          success: false,
          message: err.message || 'File upload failed'
        });
      }
      
      if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No files uploaded. Please select image files.'
        });
      }
      
      next();
    });
  };
};

// Validation middleware for image upload
export const validateImageUpload = (req: Request, res: Response, next: NextFunction) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file provided for upload'
    });
  }

  // Check file type
  const allowedTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml'
  ];

  if (!allowedTypes.includes(req.file.mimetype)) {
    // Delete the uploaded file if type is invalid
    const storage = require('../utils/storage');
    storage.deleteImage(req.file.filename);
    
    return res.status(400).json({
      success: false,
      message: 'Invalid file type. Only JPEG, PNG, GIF, WEBP, and SVG images are allowed.'
    });
  }

  next();
};