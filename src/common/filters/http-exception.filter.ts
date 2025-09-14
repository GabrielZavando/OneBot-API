import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('AllExceptionsFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const isHttp = exception instanceof HttpException;
    const status = isHttp ? (exception as HttpException).getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    let message = isHttp ? (exception as HttpException).getResponse() : 'Internal server error';

    // Log detallado del error
    this.logger.error('=== EXCEPCIÓN CAPTURADA ===');
    this.logger.error(`URL: ${request.method} ${request.url}`);
    this.logger.error(`Status: ${status}`);
    this.logger.error(`Error Type: ${exception?.constructor?.name || 'Unknown'}`);
    
    if (isHttp) {
      this.logger.error(`HTTP Exception Message:`, message);
    } else {
      this.logger.error(`Non-HTTP Exception:`, exception);
    }
    
    this.logger.error(`Request Headers:`, JSON.stringify(request.headers, null, 2));
    this.logger.error(`Request Body:`, JSON.stringify(request.body, null, 2));
    this.logger.error('=== FIN EXCEPCIÓN ===');

    // Normalizar mensaje de respuesta
    if (typeof message === 'object' && message !== null) {
      // Para errores de validación, mostrar detalles específicos
      if (status === 400 && (message as any).message) {
        response.status(status).json({
          statusCode: status,
          path: request.url,
          timestamp: new Date().toISOString(),
          message: (message as any).message,
          error: (message as any).error || 'Bad Request',
          details: message
        });
        return;
      }
    }

    response.status(status).json({
      statusCode: status,
      path: request.url,
      timestamp: new Date().toISOString(),
      message,
    });
  }
}
