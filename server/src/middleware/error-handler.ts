import type { NextFunction, Request, Response } from 'express';

export class ApiError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const isDev = process.env.NODE_ENV !== 'production';

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err && typeof err === 'object' && 'name' in err) {
    const named = err as { name: string; message?: string; stack?: string };
    if (named.name === 'ValidationError' || named.name === 'CastError') {
      res.status(400).json({ error: 'Validation Error', message: named.message });
      return;
    }
    res.status(500).json({
      error: 'Internal Server Error',
      message: named.message || 'Unexpected error',
      ...(isDev ? { stack: named.stack } : {}),
    });
    return;
  }

  res.status(500).json({ error: 'Internal Server Error' });
}
