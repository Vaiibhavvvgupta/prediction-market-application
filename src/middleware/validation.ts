import { Request, Response, NextFunction } from 'express';
import { validationResult, Result, ValidationError } from 'express-validator';
import { createRequestLogger, logger } from '../utils/logger';

/**
 * Custom error class for validation errors
 */
export class ValidationRequestError extends Error {
  public statusCode: number;
  public errors: ValidationError[];

  constructor(errors: ValidationError[]) {
    super('Validation failed');
    this.name = 'ValidationRequestError';
    this.statusCode = 400;
    this.errors = errors;
  }
}

/**
 * Middleware to validate request using express-validator
 */
export const validateRequest = (req: Request, res: Response, next: NextFunction): void => {
  const errors: Result<ValidationError> = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
    //   field: error.param,
      message: error.msg,
    //   value: error.value
    }));

    // Log validation errors
    const requestLogger = createRequestLogger(req);
    requestLogger.warn('Validation failed', {
      errors: errorMessages,
      body: req.body,
      query: req.query,
      params: req.params
    });

    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errorMessages
    });
    return;
  }

  next();
};
// };

// /**
//  * Middleware to handle validation errors gracefully
//  */
// export const handleValidationErrors = (error: Error, req: Request, res: Response, next: NextFunction): void => {
//   if (error instanceof ValidationRequestError) {
//     const errorMessages = error.errors.map(err => ({
//     //   field: err.param,
//       message: err.msg,
//     //   value: err.value
//     }));

//     res.status(error.statusCode).json({
//       success: false,
//       message: error.message,
//       errors: errorMessages
//     });
//     return;
//   }

//   next(error);
// };

// /**
//  * Utility function to create validation error messages
//  */
// export const createValidationError = (field: string, message: string, value?: any): ValidationError => {
//   return {
//     value,
//     msg: message,
//     param: field,
//     location: 'body'
//   } as ValidationError;
// };

// /**
//  * Custom validation middleware for specific scenarios
//  */
// export const validateUserExists = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
//   const { email } = req.body;
  
//   try {
//     const User = require('../models').User;
//     const existingUser = await User.findOne({ where: { email } });
    
//     if (!existingUser) {
//       const error = createValidationError('email', 'User with this email does not exist');
//       throw new ValidationRequestError([error]);
//     }
    
//     // Attach user to request for later use
//     (req as any).existingUser = existingUser;
//     next();
//   } catch (error) {
//     next(error);
//   }
// };

// /**
//  * Middleware to validate if user is the owner of the resource
//  */
// export const validateResourceOwner = (resourceType: string, idParam: string = 'id') => {
//   return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
//     try {
//       const resourceId = req.params[idParam];
//       const userId = (req as any).user.userId;
      
//       // Dynamically import the model based on resourceType
//       const model = require(`../models`)[resourceType];
      
//       if (!model) {
//         res.status(500).json({
//           success: false,
//           message: 'Invalid resource type'
//         });
//         return;
//       }
      
//       const resource = await model.findByPk(resourceId);
      
//       if (!resource) {
//         res.status(404).json({
//           success: false,
//           message: `${resourceType} not found`
//         });
//         return;
//       }
      
//       // Check if the resource belongs to the user
//       if (resource.userId !== userId && resource.creatorId !== userId) {
//         res.status(403).json({
//           success: false,
//           message: `You are not authorized to access this ${resourceType.toLowerCase()}`
//         });
//         return;
//       }
      
//       // Attach resource to request for later use
//       (req as any).resource = resource;
//       next();
//     } catch (error) {
//       next(error);
//     }
//   };
// };

// /**
//  * Middleware to validate file uploads
//  */
// export const validateFileUpload = (fieldName: string, allowedTypes: string[], maxSize: number) => {
//   return (req: Request, res: Response, next: NextFunction): void => {
//     if (!req.file) {
//       const error = createValidationError(fieldName, 'File is required');
//       throw new ValidationRequestError([error]);
//     }
    
//     // Check file type
//     if (!allowedTypes.includes(req.file.mimetype)) {
//       const error = createValidationError(
//         fieldName, 
//         `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`
//       );
//       throw new ValidationRequestError([error]);
//     }
    
//     // Check file size
//     if (req.file.size > maxSize) {
//       const error = createValidationError(
//         fieldName, 
//         `File size too large. Maximum size: ${maxSize / 1024 / 1024}MB`
//       );
//       throw new ValidationRequestError([error]);
//     }
    
//     next();
//   };
// };

// /**
//  * Middleware to validate query parameters
//  */
// export const validateQueryParams = (validParams: string[]) => {
//   return (req: Request, res: Response, next: NextFunction): void => {
//     const invalidParams = Object.keys(req.query).filter(param => !validParams.includes(param));
    
//     if (invalidParams.length > 0) {
//       const errors = invalidParams.map(param => 
//         createValidationError(param, `Invalid query parameter: ${param}`)
//       );
      
//       throw new ValidationRequestError(errors);
//     }
    
//     next();
//   };
// };

// /**
//  * Middleware to validate pagination parameters
//  */
// export const validatePagination = (req: Request, res: Response, next: NextFunction): void => {
//   const { page = '1', limit = '10' } = req.query;
  
//   const pageNum = parseInt(page as string, 10);
//   const limitNum = parseInt(limit as string, 10);
  
//   if (isNaN(pageNum) || pageNum < 1) {
//     const error = createValidationError('page', 'Page must be a positive integer');
//     throw new ValidationRequestError([error]);
//   }
  
//   if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
//     const error = createValidationError('limit', 'Limit must be between 1 and 100');
//     throw new ValidationRequestError([error]);
//   }
  
//   // Add validated values to request
//   (req as any).pagination = {
//     page: pageNum,
//     limit: limitNum,
//     offset: (pageNum - 1) * limitNum
//   };
  
//   next();
// };

// /**
//  * Create request logger for validation middleware
//  */
// const createRequestLogger = (req: Request) => {
//   const requestId = (req as any).id || 'unknown';
//   const userId = (req as any).user?.userId || 'anonymous';
//   const ip = req.ip || req.connection.remoteAddress || 'unknown';
  
//   return {
//     warn: (message: string, meta?: any) => {
//       logger.warn(message, { 
//         requestId, 
//         userId, 
//         ip, 
//         url: req.originalUrl, 
//         method: req.method,
//         ...meta 
//       });
//     }
//   };

export default validateRequest;