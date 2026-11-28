import {Injectable,type NestMiddleware} from '@nestjs/common';
import type {Request,Response,NextFunction} from 'express';

@Injectable()
export class PrivateResponseMiddleware implements NestMiddleware{
 use(req:Request,res:Response,next:NextFunction){
  const path=req.originalUrl.split('?')[0];
  const privateRoute=/^\/api\/v1\/(?:admin|partner|pos|orders|carts|deliveries|payments)(?:\/|$)/i.test(path);
  if(privateRoute||!['GET','HEAD','OPTIONS'].includes(req.method)){
   // Run before guards so authentication/validation errors carry the same privacy headers.
   res.setHeader('Cache-Control','private, no-store');
   res.setHeader('Referrer-Policy','no-referrer');
   res.setHeader('X-Content-Type-Options','nosniff');
  }
  next();
 }
}
