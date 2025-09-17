import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { LoggerService } from '../utils/logger.service';

/**
 * Interceptor para medir timing de operaciones
 */
@Injectable()
export class TimingInterceptor implements NestInterceptor {
  constructor(private readonly loggerService: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const startTime = Date.now();
    const request = context.switchToHttp().getRequest();
    const { method, url } = request;
    const className = context.getClass().name;
    const handlerName = context.getHandler().name;
    
    const operationName = `${className}.${handlerName}`;
    
    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - startTime;
        
        // Log timing para operaciones que toman más de cierto umbral
        if (duration > 100) {
          this.loggerService.timing(
            operationName,
            duration,
            'HTTP',
            {
              method,
              url,
              className,
              handlerName,
            }
          );
        }
      }),
    );
  }
}