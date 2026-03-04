import { Request, Response, NextFunction } from 'express';

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      const decoded = Buffer.from(token, 'base64').toString('utf8');
      const [userId] = decoded.split(':');
      (req as any).userId = userId;
    } catch (e) {
      console.error('Token解析失败:', e);
    }
  }
  
  next();
}
