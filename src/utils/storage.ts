import { Request } from 'express';
import * as multer from 'multer';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { logger } from './logger';

// Supported image formats
const supportedImageFormats = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml'
];

// Ensure upload directory exists
const uploadDir = 'uploads/images';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// File filter function
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (supportedImageFormats.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}. Supported types: ${supportedImageFormats.join(', ')}`));
  }
};

// Configure multer
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 1 // Single file upload
  }
});

// Generate public URL for the uploaded file
export const generateImageUrl = (req: Request, filename: string): string => {
  const protocol = req.secure ? 'https' : 'http';
  const host = req.get('host');
  return `${protocol}://${host}/uploads/images/${filename}`;
};

// Delete file from storage
export const deleteImage = (filename: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const filePath = path.join(uploadDir, filename);
    
    fs.unlink(filePath, (err) => {
      if (err) {
        logger.error('Error deleting image:', err);
        reject(err);
      } else {
        logger.info(`Image deleted: ${filename}`);
        resolve();
      }
    });
  });
};

// Get file information
export const getImageInfo = (filename: string): Promise<fs.Stats> => {
  return new Promise((resolve, reject) => {
    const filePath = path.join(uploadDir, filename);
    
    fs.stat(filePath, (err, stats) => {
      if (err) {
        reject(err);
      } else {
        resolve(stats);
      }
    });
  });
};

// Check if file exists
export const imageExists = (filename: string): Promise<boolean> => {
  return new Promise((resolve) => {
    const filePath = path.join(uploadDir, filename);
    
    fs.access(filePath, fs.constants.F_OK, (err) => {
      resolve(!err);
    });
  });
};

export default {
  upload,
  generateImageUrl,
  deleteImage,
  getImageInfo,
  imageExists
};