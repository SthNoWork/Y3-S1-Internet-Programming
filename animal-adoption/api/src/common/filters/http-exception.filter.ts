import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string[] = ['Internal server error'];
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      const fallbackError =
        HttpStatus[status]
          ?.toString()
          .toLowerCase()
          .split('_')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ') ?? 'Error';

      if (typeof body === 'string') {
        message = [body];
        error = fallbackError;
      } else if (typeof body === 'object' && body !== null) {
        const obj = body as { message?: string | string[]; error?: string };
        if (obj.message !== undefined) {
          message = Array.isArray(obj.message) ? obj.message : [obj.message];
        }
        error = obj.error ?? fallbackError;
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002': {
          status = HttpStatus.CONFLICT;
          error = 'Conflict';
          const target = exception.meta?.target;
          message = [
            Array.isArray(target)
              ? `Unique constraint failed on: ${target.join(', ')}`
              : 'A record with that unique value already exists',
          ];
          break;
        }
        case 'P2003':
          status = HttpStatus.BAD_REQUEST;
          error = 'Bad Request';
          message = ['Invalid reference: related record does not exist'];
          break;
        case 'P2025':
          status = HttpStatus.NOT_FOUND;
          error = 'Not Found';
          message = ['Requested record was not found'];
          break;
      }
    }

    response.status(status).json({ statusCode: status, message, error });
  }
}
