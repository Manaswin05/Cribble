import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ApiError } from './error-handler';

export function requireFields(fields: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const missing = fields.filter(f => req.body?.[f] === undefined || req.body?.[f] === '');
    if (missing.length > 0) {
      next(new ApiError(400, `Missing required field(s): ${missing.join(', ')}`));
      return;
    }
    next();
  };
}

export function requireDatabase(_req: Request, res: Response, next: NextFunction) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      error: 'Database unavailable',
      message: 'MongoDB is not connected. Set MONGODB_URI or continue using client local-first storage.',
    });
    return;
  }
  next();
}
