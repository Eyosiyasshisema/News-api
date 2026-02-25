import { Request, Response, NextFunction } from 'express';
import { sendResponse } from '../utils/response';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack); 
  
  const status = err.status || 500;
  const message = err.message || "An unexpected error occurred";
  
  return sendResponse(res, status, false, message, null, [message]);
};