import { Request, Response, NextFunction } from 'express';
import ErrorResponse from './interfaces/ErrorResponse';
import logger from './lib/logger'

export function notFound(req: Request, res: Response, next: NextFunction) {
  res.status(404);
  const error = new Error(`🔍 - Not Found - ${req.originalUrl}`);
  next(error);
}

export function errorHandler(err: Error, req: Request, res: Response<ErrorResponse>, next: NextFunction) {
  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode);
  res.json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? '🥞' : err.stack,
  });
}

export async function auth(req: Request, res: Response, next: NextFunction) {
  const bearer = req.headers['authorization']
  if ( !bearer ) return res.status(403).send({ message: 'Not allowed' })
  
  const token = bearer.split('bearer ')[1]

  if ( token !== process.env.TOKEN ) {
    logger.error(`TOKEN FAILED! authToken: ${token}`)
    return res.status(403).send({ message: 'Not allowed' })
  }

  req.token = token

  next()
}