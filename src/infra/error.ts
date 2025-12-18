import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

export class AppError extends Error { constructor(public status: number, message: string, public code?: string){ super(message);} }
export class NotFoundError extends AppError { constructor(msg="Not Found"){super(404,msg);} }
export class BadRequestError extends AppError { constructor(msg="Bad Request"){super(400,msg);} }
export class ConflictError extends AppError { constructor(msg="Conflict"){super(409,msg);} }
export class ForbiddenError extends AppError { constructor(msg="Forbidden"){super(403,msg);} }

export function errorMiddleware(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message, code: err.code });
  if (err instanceof ZodError) return res.status(400).json({ error: "ValidationError", details: err.errors });
  console.error(err);
  return res.status(500).json({ error: "InternalServerError" });
}
