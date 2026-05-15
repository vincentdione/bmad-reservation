import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

const PrismaClientKnownRequestError = (Prisma as any).PrismaClientKnownRequestError;

@Catch(PrismaClientKnownRequestError)
export class PrismaClientExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaClientExceptionFilter.name);

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'DATABASE_ERROR';
    let message = 'Erreur base de données';

    switch (exception.code) {
      case 'P2002':
        status = HttpStatus.CONFLICT;
        code = 'UNIQUE_CONSTRAINT';
        message = 'Cette ressource existe déjà';
        break;
      case 'P2025':
        status = HttpStatus.NOT_FOUND;
        code = 'NOT_FOUND';
        message = 'Ressource introuvable';
        break;
      case 'P2003':
        status = HttpStatus.BAD_REQUEST;
        code = 'FOREIGN_KEY_ERROR';
        message = 'Référence invalide';
        break;
      case 'P2014':
        status = HttpStatus.BAD_REQUEST;
        code = 'RELATION_ERROR';
        message = 'Violation de relation';
        break;
    }

    this.logger.warn(`Prisma ${exception.code}: ${exception.message}`);

    response.status(status).json({
      success: false,
      error: { code, message, details: exception.meta },
    });
  }
}
