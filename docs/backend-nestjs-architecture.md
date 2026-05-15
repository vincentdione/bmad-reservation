# Architecture Backend NestJS — Plateforme de Location

> **Framework:** NestJS 10+  
> **Langage:** TypeScript 5 (strict)  
> **ORM:** Prisma 5+  
> **Validation:** Zod  
> **Auth:** JWT + OAuth2  
> **Cache:** Redis (via ioredis)  
> **Pattern:** Modular Monolith (Clean Architecture)

---

## Table des Matières

1. [Structure du Projet](#1-structure-du-projet)
2. [Core Module](#2-core-module)
3. [Auth Module](#3-auth-module)
4. [Users Module](#4-users-module)
5. [Properties Module](#5-properties-module)
6. [Bookings Module](#6-bookings-module)
7. [Payments Module](#7-payments-module)
8. [Reviews Module](#8-reviews-module)
9. [Messages Module](#9-messages-module)
10. [Notifications Module](#10-notifications-module)
11. [Admin Module](#11-admin-module)
12. [Search Module](#12-search-module)
13. [Media Module](#13-media-module)
14. [App Bootstrap](#14-app-bootstrap)

---

## 1. Structure du Projet

```
apps/api/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   ├── seed.ts
│   └── seed-data/
│
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   │
│   ├── core/
│   │   ├── config/
│   │   ├── database/
│   │   ├── redis/
│   │   ├── logger/
│   │   ├── filters/
│   │   ├── interceptors/
│   │   ├── guards/
│   │   ├── pipes/
│   │   ├── decorators/
│   │   └── common/
│   │
│   └── modules/
│       ├── auth/
│       ├── users/
│       ├── properties/
│       ├── bookings/
│       ├── payments/
│       ├── reviews/
│       ├── messages/
│       ├── notifications/
│       ├── admin/
│       ├── search/
│       ├── media/
│       ├── wishlists/
│       └── webhooks/
│
├── test/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── .env
├── .env.example
├── nest-cli.json
├── tsconfig.json
├── tsconfig.build.json
└── package.json
```

---

## 2. Core Module

### 2.1 Config Module

```typescript
// core/config/config.schema.ts
import { z } from 'zod';

export const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),

  // Database
  DATABASE_URL: z.string().url(),
  DATABASE_URL_DIRECT: z.string().url().optional(),

  // Redis
  REDIS_URL: z.string().url(),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),

  // OAuth
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.string().url().optional(),
  APPLE_CLIENT_ID: z.string().optional(),
  APPLE_TEAM_ID: z.string().optional(),
  APPLE_KEY_ID: z.string().optional(),
  APPLE_PRIVATE_KEY: z.string().optional(),

  // Stripe
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_CURRENCY: z.string().default('xof'),

  // AWS S3 / MinIO
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default('eu-west-3'),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  S3_BUCKET: z.string().default('reservation-app'),

  // Email
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().email().default('noreply@reservation.app'),

  // Rate Limiting
  THROTTLE_TTL: z.coerce.number().default(60),
  THROTTLE_LIMIT: z.coerce.number().default(100),

  // CORS
  CORS_ORIGINS: z.string().default('http://localhost:3000'),

  // API
  API_PREFIX: z.string().default('api/v1'),
  API_BODY_LIMIT: z.string().default('10mb'),
});

export type Config = z.infer<typeof configSchema>;
```

```typescript
// core/config/config.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { Config, configSchema } from './config.schema';

@Injectable()
export class ConfigService {
  private readonly logger = new Logger(ConfigService.name);
  private config: Config;

  constructor() {
    const result = configSchema.safeParse(process.env);
    if (!result.success) {
      this.logger.fatal('Configuration invalide: ' + result.error.message);
      process.exit(1);
    }
    this.config = result.data;
  }

  get<T = string>(key: keyof Config): T {
    return this.config[key] as T;
  }

  get isDev(): boolean {
    return this.config.NODE_ENV === 'development';
  }

  get isProd(): boolean {
    return this.config.NODE_ENV === 'production';
  }

  get corsOrigins(): string[] {
    return this.config.CORS_ORIGINS.split(',').map((s) => s.trim());
  }
}
```

```typescript
// core/config/config.module.ts
import { Global, Module } from '@nestjs/common';
import { ConfigService } from './config.service';

@Global()
@Module({
  providers: [ConfigService],
  exports: [ConfigService],
})
export class AppConfigModule {}
```

### 2.2 Database Module (Prisma)

```typescript
// core/database/prisma.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'stdout', level: 'info' },
        { emit: 'stdout', level: 'warn' },
        { emit: 'stdout', level: 'error' },
      ],
      errorFormat: 'colorless',
    });

    if (process.env.NODE_ENV === 'development') {
      this.$on('query' as never, (e: any) => {
        if (e.duration > 100) {
          this.logger.warn(`Slow query (${e.duration}ms): ${e.query}`);
        }
      });
    }
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Prisma connecté à PostgreSQL');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Prisma déconnecté');
  }

  // Soft-delete helper
  get softDelete() {
    return {
      where: { deletedAt: null },
    };
  }
}
```

```typescript
// core/database/database.module.ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
```

### 2.3 Redis Module

```typescript
// core/redis/redis.service.ts
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { ConfigService } from '../config/config.service';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  // Logical databases
  private readonly cache: Redis;
  private readonly session: Redis;
  private readonly rateLimit: Redis;
  private readonly queue: Redis;
  private readonly pubSub: Redis;

  constructor(config: ConfigService) {
    const url = config.get<string>('REDIS_URL');

    this.client = new Redis(url, { lazyConnect: true });

    this.cache = new Redis(url, { lazyConnect: true, db: 0 });
    this.session = new Redis(url, { lazyConnect: true, db: 1 });
    this.rateLimit = new Redis(url, { lazyConnect: true, db: 2 });
    this.queue = new Redis(url, { lazyConnect: true, db: 3 });
    this.pubSub = new Redis(url, { lazyConnect: true, db: 4 });

    this.client.on('error', (err) =>
      this.logger.error('Redis erreur:', err),
    );
  }

  get cacheClient(): Redis {
    return this.cache;
  }

  get sessionClient(): Redis {
    return this.session;
  }

  get rateLimitClient(): Redis {
    return this.rateLimit;
  }

  get queueClient(): Redis {
    return this.queue;
  }

  get pubSubClient(): Redis {
    return this.pubSub;
  }

  async onModuleDestroy() {
    await Promise.all([
      this.client.quit(),
      this.cache.quit(),
      this.session.quit(),
      this.rateLimit.quit(),
      this.queue.quit(),
      this.pubSub.quit(),
    ]);
  }
}
```

```typescript
// core/redis/cache.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from './redis.service';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  constructor(private readonly redis: RedisService) {}

  async get<T>(key: string): Promise<T | null> {
    const data = await this.redis.cacheClient.get(key);
    if (!data) return null;
    return JSON.parse(data) as T;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.redis.cacheClient.setex(key, ttlSeconds, JSON.stringify(value));
  }

  async del(key: string): Promise<void> {
    await this.redis.cacheClient.del(key);
  }

  async delPattern(pattern: string): Promise<void> {
    const keys = await this.redis.cacheClient.keys(pattern);
    if (keys.length > 0) {
      await this.redis.cacheClient.del(...keys);
    }
  }

  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttlSeconds: number,
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;

    const value = await factory();
    await this.set(key, value, ttlSeconds);
    return value;
  }
}
```

```typescript
// core/redis/redis.module.ts
import { Global, Module } from '@nestjs/common';
import { RedisService } from './redis.service';
import { CacheService } from './cache.service';

@Global()
@Module({
  providers: [RedisService, CacheService],
  exports: [RedisService, CacheService],
})
export class RedisModule {}
```

### 2.4 Logger Module

```typescript
// core/logger/logger.service.ts
import { Injectable, LoggerService, LogLevel } from '@nestjs/common';
import pino from 'pino';

@Injectable()
export class AppLogger implements LoggerService {
  private logger: pino.Logger;

  constructor() {
    this.logger = pino({
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
      transport:
        process.env.NODE_ENV !== 'production'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
      redact: ['req.headers.authorization', 'req.headers.cookie'],
    });
  }

  log(message: any, context?: string) {
    this.logger.info({ context }, message);
  }

  error(message: any, trace?: string, context?: string) {
    this.logger.error({ context, trace }, message);
  }

  warn(message: any, context?: string) {
    this.logger.warn({ context }, message);
  }

  debug(message: any, context?: string) {
    this.logger.debug({ context }, message);
  }

  verbose(message: any, context?: string) {
    this.logger.trace({ context }, message);
  }
}
```

### 2.5 Global Filters

```typescript
// core/filters/http-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'Une erreur interne est survenue';
    let details: unknown = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object') {
        const r = res as Record<string, unknown>;
        message = (r.message as string) || message;
        code = (r.code as string) || exception.name;
        details = r.details;
      }
    }

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} - ${status}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(status).json({
      success: false,
      error: { code, message, details, path: request.url, timestamp: new Date().toISOString() },
    });
  }
}
```

```typescript
// core/filters/prisma-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaClientExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaClientExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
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

    this.logger.warn(`Prisma error ${exception.code}: ${exception.message}`);

    response.status(status).json({
      success: false,
      error: { code, message, details: exception.meta },
    });
  }
}
```

### 2.6 Interceptors

```typescript
// core/interceptors/transform.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface SuccessResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, SuccessResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<SuccessResponse<T>> {
    return next.handle().pipe(
      map((data) => {
        // Handle paginated responses
        if (data && typeof data === 'object' && 'data' in data && 'meta' in data) {
          return {
            success: true,
            data: (data as any).data,
            meta: (data as any).meta,
          };
        }
        return { success: true, data };
      }),
    );
  }
}
```

```typescript
// core/interceptors/logging.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, ip } = request;
    const now = Date.now();
    const requestId = crypto.randomUUID();

    request.requestId = requestId;

    return next.handle().pipe(
      tap(() => {
        const response = context.switchToHttp().getResponse();
        const duration = Date.now() - now;
        this.logger.log(
          `${method} ${url} ${response.statusCode} ${duration}ms [${requestId}]`,
        );
      }),
    );
  }
}
```

```typescript
// core/interceptors/cache.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { CacheService } from '../redis/cache.service';

const CACHE_KEY_METADATA = 'cache_key';
const CACHE_TTL_METADATA = 'cache_ttl';

export const Cacheable = (key: string, ttl: number) => {
  return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(CACHE_KEY_METADATA, key, target, propertyKey);
    Reflect.defineMetadata(CACHE_TTL_METADATA, ttl, target, propertyKey);
  };
};

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CacheInterceptor.name);

  constructor(
    private readonly cacheService: CacheService,
    private readonly reflector: Reflector,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const handler = context.getHandler();
    const cacheKey = this.reflector.get<string>(CACHE_KEY_METADATA, handler);
    const ttl = this.reflector.get<number>(CACHE_TTL_METADATA, handler);

    if (!cacheKey || ttl === undefined) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const key = typeof cacheKey === 'function' ? cacheKey(request) : cacheKey;

    const cached = await this.cacheService.get(key);
    if (cached !== null) {
      return of({ success: true, data: cached, fromCache: true });
    }

    return next.handle().pipe(
      tap(async (response) => {
        if (response?.data) {
          await this.cacheService.set(key, response.data, ttl);
        }
      }),
    );
  }
}
```

### 2.7 Guards

```typescript
// core/guards/jwt-auth.guard.ts
import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) return true;

    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      if (info?.name === 'TokenExpiredError') {
        throw new UnauthorizedException({
          code: 'TOKEN_EXPIRED',
          message: 'Token expiré',
        });
      }
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Authentification requise',
      });
    }
    return user;
  }
}
```

```typescript
// core/guards/roles.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user) {
      throw new ForbiddenException('Authentification requise');
    }

    const hasRole = requiredRoles.includes(user.role);
    if (!hasRole) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: `Accès réservé aux rôles: ${requiredRoles.join(', ')}`,
      });
    }

    return true;
  }
}
```

```typescript
// core/guards/owner.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../database/prisma.service';

const OWNER_TYPE_METADATA = 'owner_type';

@Injectable()
export class OwnerGuard implements CanActivate {
  private readonly logger = new Logger(OwnerGuard.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const params = request.params;

    const ownerType = this.reflector.get<string>(OWNER_TYPE_METADATA, context.getHandler());

    if (!ownerType || !params.id) return true;

    if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') return true;

    let resource: { ownerId?: string; guestId?: string; userId?: string } | null = null;

    switch (ownerType) {
      case 'property':
        resource = await this.prisma.property.findUnique({
          where: { id: params.id },
          select: { ownerId: true },
        });
        break;
      case 'booking':
        resource = await this.prisma.booking.findUnique({
          where: { id: params.id },
          select: { guestId: true },
        });
        // Also check host ownership
        if (resource) {
          const property = await this.prisma.property.findUnique({
            where: { id: (resource as any).propertyId },
            select: { ownerId: true },
          });
          if (property?.ownerId === user.id) return true;
        }
        break;
    }

    if (!resource) {
      throw new NotFoundException('Ressource introuvable');
    }

    if (resource.ownerId !== user.id && resource.guestId !== user.id) {
      throw new ForbiddenException({
        code: 'NOT_OWNER',
        message: 'Vous n\'êtes pas le propriétaire de cette ressource',
      });
    }

    return true;
  }
}

export const OwnerResource = (type: string) => {
  return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(OWNER_TYPE_METADATA, type, target, propertyKey);
  };
};
```

### 2.8 Decorators

```typescript
// core/decorators/public.decorator.ts
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
```

```typescript
// core/decorators/roles.decorator.ts
import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
```

```typescript
// core/decorators/current-user.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export const CurrentUser = createParamDecorator(
  (data: keyof JwtPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);
```

### 2.9 Validation Pipe (Zod)

```typescript
// core/pipes/zod-validation.pipe.ts
import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
} from '@nestjs/common';
import { ZodSchema, ZodError } from 'zod';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private schema: ZodSchema) {}

  transform(value: unknown, _metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      const details = result.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
        code: e.code,
      }));

      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Données invalides',
        details,
      });
    }

    return result.data;
  }
}

// Factory for use in controllers
export function ZodBody(schema: ZodSchema) {
  return {
    type: undefined,
    pipes: [new ZodValidationPipe(schema)],
  };
}
```

### 2.10 Common DTOs

```typescript
// core/common/pagination.dto.ts
import { z } from 'zod';

export const paginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationDto = z.infer<typeof paginationSchema>;

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    cursor: string | null;
    hasMore: boolean;
    total?: number;
  };
}

export function paginate<T>(
  data: T[],
  limit: number,
  getCursor: (item: T) => string,
): PaginatedResult<T> {
  const hasMore = data.length > limit;
  const items = hasMore ? data.slice(0, limit) : data;

  return {
    data: items,
    meta: {
      cursor: items.length > 0 ? getCursor(items[items.length - 1]) : null,
      hasMore,
    },
  };
}
```

```typescript
// core/common/api-response.ts
export class ApiResponse<T> {
  success = true as const;
  data: T;
  meta?: Record<string, unknown>;

  constructor(data: T, meta?: Record<string, unknown>) {
    this.data = data;
    this.meta = meta;
  }

  static ok<T>(data: T): ApiResponse<T> {
    return new ApiResponse(data);
  }

  static paginated<T>(data: T[], meta: Record<string, unknown>): ApiResponse<T[]> {
    return new ApiResponse(data, meta);
  }
}
```

---

## 3. Auth Module

```typescript
// modules/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { AuthSerializer } from './auth.serializer';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    UsersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, JwtRefreshStrategy, GoogleStrategy, AuthSerializer],
  exports: [AuthService],
})
export class AuthModule {}
```

```typescript
// modules/auth/auth.service.ts
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../core/database/prisma.service';
import { RedisService } from '../../core/redis/redis.service';
import { ConfigService } from '../../core/config/config.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from '../../core/decorators/current-user.decorator';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException({
        code: 'EMAIL_EXISTS',
        message: 'Cet email est déjà utilisé',
      });
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        role: 'GUEST',
        profile: {
          create: {
            firstName: dto.firstName,
            lastName: dto.lastName,
            displayName: `${dto.firstName} ${dto.lastName}`,
          },
        },
      },
      include: { profile: true },
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role);

    this.logger.log(`Nouvel utilisateur: ${user.email}`);

    return { user: this.sanitizeUser(user), ...tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { profile: true },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Email ou mot de passe incorrect',
      });
    }

    if (user.deletedAt) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_DELETED',
        message: 'Ce compte a été supprimé',
      });
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_LOCKED',
        message: 'Compte temporairement verrouillé',
      });
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      await this.handleFailedLogin(user.id);
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Email ou mot de passe incorrect',
      });
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), failedLoginAttempts: 0 },
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role);

    return { user: this.sanitizeUser(user), ...tokens };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      });

      // Check if token is blacklisted
      const isBlacklisted = await this.redis.sessionClient.get(
        `blacklist:${payload.jti}`,
      );
      if (isBlacklisted) {
        throw new UnauthorizedException({
          code: 'TOKEN_REVOKED',
          message: 'Token révoqué',
        });
      }

      // Blacklist old refresh token (rotation)
      await this.redis.sessionClient.setex(
        `blacklist:${payload.jti}`,
        7 * 24 * 60 * 60,
        'revoked',
      );

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: { profile: true },
      });

      if (!user || user.deletedAt) {
        throw new UnauthorizedException('Utilisateur introuvable');
      }

      return this.generateTokens(user.id, user.email, user.role);
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token invalide ou expiré',
      });
    }
  }

  async logout(userId: string, accessToken: string, refreshToken: string) {
    // Blacklist tokens
    const accessPayload = this.jwtService.decode(accessToken) as JwtPayload;
    const refreshPayload = this.jwtService.decode(refreshToken) as JwtPayload;

    if (accessPayload?.jti) {
      const exp = accessPayload.exp! - Math.floor(Date.now() / 1000);
      if (exp > 0) {
        await this.redis.sessionClient.setex(
          `blacklist:${accessPayload.jti}`,
          exp,
          'revoked',
        );
      }
    }

    if (refreshPayload?.jti) {
      const exp = refreshPayload.exp! - Math.floor(Date.now() / 1000);
      if (exp > 0) {
        await this.redis.sessionClient.setex(
          `blacklist:${refreshPayload.jti}`,
          exp,
          'revoked',
        );
      }
    }
  }

  async validateOAuthUser(provider: string, providerId: string, profile: any) {
    const identity = await this.prisma.identity.findUnique({
      where: { provider_providerId: { provider, providerId } },
      include: { user: { include: { profile: true } } },
    });

    if (identity) return identity.user;

    // Check if email already registered
    const existingUser = profile.email
      ? await this.prisma.user.findUnique({ where: { email: profile.email } })
      : null;

    if (existingUser) {
      // Link OAuth to existing account
      await this.prisma.identity.create({
        data: {
          userId: existingUser.id,
          provider,
          providerId,
          email: profile.email,
        },
      });
      return existingUser;
    }

    // Create new user
    const user = await this.prisma.user.create({
      data: {
        email: profile.email || `${providerId}@${provider}.temp`,
        role: 'GUEST',
        isEmailVerified: true,
        profile: {
          create: {
            firstName: profile.firstName || '',
            lastName: profile.lastName || '',
            displayName: profile.displayName || profile.email?.split('@')[0],
            avatarUrl: profile.avatarUrl,
            hasEmailVerified: true,
          },
        },
        identities: {
          create: {
            provider,
            providerId,
            email: profile.email,
            avatarUrl: profile.avatarUrl,
          },
        },
      },
      include: { profile: true },
    });

    return user;
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const accessJti = uuidv4();
    const refreshJti = uuidv4();

    const accessPayload: JwtPayload & { jti: string } = {
      sub: userId,
      email,
      role,
      jti: accessJti,
    };

    const accessToken = this.jwtService.sign(accessPayload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRY'),
    });

    const refreshToken = this.jwtService.sign(
      { sub: userId, jti: refreshJti },
      {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRY'),
      },
    );

    return { accessToken, refreshToken };
  }

  private async handleFailedLogin(userId: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { failedLoginAttempts: { increment: 1 } },
    });

    if (user.failedLoginAttempts >= 5) {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          lockedUntil: new Date(Date.now() + 15 * 60 * 1000), // 15 min
          failedLoginAttempts: 0,
        },
      });
    }
  }

  private sanitizeUser(user: any) {
    const { passwordHash, ...rest } = user;
    return rest;
  }
}
```

```typescript
// modules/auth/strategies/jwt.strategy.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '../../../core/config/config.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { RedisService } from '../../../core/redis/redis.service';
import { JwtPayload } from '../../../core/decorators/current-user.decorator';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET'),
      ignoreExpiration: false,
      passReqToCallback: true,
    });
  }

  async validate(req: any, payload: JwtPayload) {
    // Check blacklist
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
    const decoded = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    const isBlacklisted = await this.redis.sessionClient.get(
      `blacklist:${decoded.jti}`,
    );

    if (isBlacklisted) {
      throw new UnauthorizedException({
        code: 'TOKEN_REVOKED',
        message: 'Token révoqué',
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        isVerified: true,
        deletedAt: true,
      },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }

    return user;
  }
}
```

```typescript
// modules/auth/strategies/jwt-refresh.strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { ConfigService } from '../../../core/config/config.service';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
      secretOrKey: config.get<string>('JWT_REFRESH_SECRET'),
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: any) {
    return payload;
  }
}
```

```typescript
// modules/auth/dtos/register.dto.ts
import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z.string().email('Email invalide').max(255),
    password: z
      .string()
      .min(8, '8 caractères minimum')
      .max(128)
      .regex(/[A-Z]/, 'Doit contenir une majuscule')
      .regex(/[a-z]/, 'Doit contenir une minuscule')
      .regex(/[0-9]/, 'Doit contenir un chiffre'),
    confirmPassword: z.string(),
    firstName: z.string().min(1).max(100).trim(),
    lastName: z.string().min(1).max(100).trim(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  });

export type RegisterDto = z.infer<typeof registerSchema>;
```

```typescript
// modules/auth/dtos/login.dto.ts
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});

export type LoginDto = z.infer<typeof loginSchema>;
```

```typescript
// modules/auth/auth.controller.ts
import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { registerSchema } from './dto/register.dto';
import { loginSchema } from './dto/login.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { Public } from '../../core/decorators/public.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';

@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  async register(
    @Body(new ZodValidationPipe(registerSchema)) dto: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(dto);
    this.setAuthCookies(res, result.accessToken, result.refreshToken);
    return result;
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) dto: any,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto);
    this.setAuthCookies(res, result.accessToken, result.refreshToken);
    return result;
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body('refreshToken') refreshToken: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.refresh(refreshToken);
    this.setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    return tokens;
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @CurrentUser('sub') userId: string,
    @Body('refreshToken') refreshToken: string,
    @Req() req: Request,
  ) {
    const authHeader = req.headers.authorization;
    const accessToken = authHeader?.replace('Bearer ', '');
    await this.authService.logout(userId, accessToken!, refreshToken);
  }

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ) {
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60 * 1000, // 15 min
      path: '/',
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/api/v1/auth/refresh',
    });
  }
}
```

---

## 4. Users Module

```typescript
// modules/users/users.module.ts
import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
```

```typescript
// modules/users/users.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CacheService } from '../../core/redis/cache.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async findById(id: string) {
    const user = await this.cache.getOrSet(
      `user:${id}`,
      () =>
        this.prisma.user.findUnique({
          where: { id, deletedAt: null },
          include: { profile: true },
        }),
      300,
    );

    if (!user) throw new NotFoundException('Utilisateur introuvable');
    return user;
  }

  async findPublicProfile(id: string) {
    return this.prisma.user.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        role: true,
        profile: {
          select: {
            firstName: true,
            lastName: true,
            displayName: true,
            avatarUrl: true,
            bio: true,
            city: true,
            country: true,
            isSuperhost: true,
            hostedSince: true,
            responseRate: true,
            responseTimeMinutes: true,
            totalReviews: true,
            averageRating: true,
          },
        },
      },
    });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        profile: {
          update: dto,
        },
      },
      include: { profile: true },
    });

    await this.cache.del(`user:${userId}`);
    return user;
  }

  async getHostProperties(hostId: string) {
    return this.prisma.property.findMany({
      where: { ownerId: hostId, deletedAt: null },
      include: {
        media: { where: { isCover: true }, take: 1 },
        _count: { select: { bookings: true, reviews: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getHostReviews(hostId: string) {
    return this.prisma.review.findMany({
      where: { targetId: hostId, status: 'PUBLISHED' },
      include: {
        author: { select: { profile: { select: { firstName: true, avatarUrl: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
```

```typescript
// modules/users/users.controller.ts
import { Controller, Get, Patch, Param, Body } from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { OwnerResource } from '../../core/guards/owner.guard';

@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getProfile(@CurrentUser('sub') userId: string) {
    return this.usersService.findById(userId);
  }

  @Patch('me')
  async updateProfile(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(updateProfileDtoSchema)) dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(userId, dto);
  }

  @Get(':id')
  async getPublicProfile(@Param('id') id: string) {
    return this.usersService.findPublicProfile(id);
  }

  @Get(':id/properties')
  async getHostProperties(@Param('id') id: string) {
    return this.usersService.getHostProperties(id);
  }

  @Get(':id/reviews')
  async getHostReviews(@Param('id') id: string) {
    return this.usersService.getHostReviews(id);
  }
}
```

---

## 5. Properties Module

```typescript
// modules/properties/properties.module.ts
import { Module } from '@nestjs/common';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';

@Module({
  controllers: [PropertiesController],
  providers: [PropertiesService],
  exports: [PropertiesService],
})
export class PropertiesModule {}
```

```typescript
// modules/properties/properties.service.ts
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CacheService } from '../../core/redis/cache.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { SearchPropertyDto } from './dto/search-property.dto';
import { slugify } from '../../common/utils/slugify';
import { PropertyStatus } from '@prisma/client';

@Injectable()
export class PropertiesService {
  private readonly logger = new Logger(PropertiesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async create(ownerId: string, dto: CreatePropertyDto) {
    const slug = await this.generateUniqueSlug(dto.title);

    const property = await this.prisma.property.create({
      data: {
        ownerId,
        slug,
        title: dto.title,
        description: dto.description,
        propertyType: dto.propertyType,
        roomType: dto.roomType,
        maxGuests: dto.maxGuests,
        bedrooms: dto.bedrooms,
        beds: dto.beds,
        bathrooms: dto.bathrooms,
        address: dto.address,
        city: dto.city,
        country: dto.country,
        lat: dto.lat,
        lng: dto.lng,
        basePrice: dto.basePrice,
        cleaningFee: dto.cleaningFee,
        securityDeposit: dto.securityDeposit,
        cancellationPolicy: dto.cancellationPolicy,
        instantBook: dto.instantBook,
        checkInTime: dto.checkInTime,
        checkOutTime: dto.checkOutTime,
        amenities: {
          create: dto.amenityIds?.map((id) => ({ amenityId: id })) || [],
        },
      },
      include: {
        amenities: { include: { amenity: true } },
        media: { orderBy: { sortOrder: 'asc' } },
      },
    });

    // Update host profile stats
    await this.prisma.profile.update({
      where: { userId: ownerId },
      data: { totalProperties: { increment: 1 } },
    });

    this.logger.log(`Propriété créée: ${slug}`);
    return property;
  }

  async findById(id: string) {
    const property = await this.cache.getOrSet(
      `property:${id}`,
      () =>
        this.prisma.property.findFirst({
          where: { id, deletedAt: null },
          include: {
            media: { orderBy: { sortOrder: 'asc' } },
            amenities: { include: { amenity: true } },
            owner: {
              select: {
                id: true,
                profile: {
                  select: {
                    displayName: true,
                    avatarUrl: true,
                    isSuperhost: true,
                    responseRate: true,
                    responseTimeMinutes: true,
                  },
                },
              },
            },
            _count: { select: { reviews: true, bookings: true } },
          },
        }),
      300,
    );

    if (!property) throw new NotFoundException('Propriété introuvable');
    return property;
  }

  async findBySlug(slug: string) {
    const property = await this.prisma.property.findUnique({
      where: { slug, deletedAt: null },
      include: {
        media: { orderBy: { sortOrder: 'asc' } },
        amenities: { include: { amenity: true } },
        owner: {
          select: {
            id: true,
            profile: {
              select: {
                displayName: true,
                avatarUrl: true,
                bio: true,
                isSuperhost: true,
                hostedSince: true,
                responseRate: true,
                responseTimeMinutes: true,
                totalReviews: true,
                averageRating: true,
              },
            },
          },
        },
        reviews: {
          where: { status: 'PUBLISHED' },
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            author: {
              select: {
                profile: { select: { firstName: true, avatarUrl: true } },
              },
            },
          },
        },
        _count: { select: { reviews: true, bookings: true } },
      },
    });

    if (!property) throw new NotFoundException('Annonce introuvable');
    return property;
  }

  async update(propertyId: string, userId: string, dto: UpdatePropertyDto) {
    await this.verifyOwnership(propertyId, userId);

    const property = await this.prisma.property.update({
      where: { id: propertyId },
      data: {
        ...dto,
        amenities: dto.amenityIds
          ? {
              deleteMany: {},
              create: dto.amenityIds.map((id) => ({ amenityId: id })),
            }
          : undefined,
      },
      include: {
        amenities: { include: { amenity: true } },
        media: { orderBy: { sortOrder: 'asc' } },
      },
    });

    await this.cache.del(`property:${propertyId}`);
    return property;
  }

  async publish(propertyId: string, userId: string) {
    await this.verifyOwnership(propertyId, userId);
    await this.verifyPublishable(propertyId);

    const property = await this.prisma.property.update({
      where: { id: propertyId },
      data: {
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
    });

    await this.cache.del(`property:${propertyId}`);
    return property;
  }

  async search(dto: SearchPropertyDto) {
    const where: any = {
      status: 'PUBLISHED',
      deletedAt: null,
    };

    if (dto.city) {
      where.city = { contains: dto.city, mode: 'insensitive' };
    }

    if (dto.guests) {
      where.maxGuests = { gte: dto.guests };
    }

    if (dto.minPrice || dto.maxPrice) {
      where.basePrice = {};
      if (dto.minPrice) where.basePrice.gte = dto.minPrice;
      if (dto.maxPrice) where.basePrice.lte = dto.maxPrice;
    }

    if (dto.propertyType) {
      where.propertyType = dto.propertyType;
    }

    if (dto.amenities?.length) {
      where.amenities = {
        some: {
          amenityId: { in: dto.amenities },
        },
      };
    }

    if (dto.instantBook !== undefined) {
      where.instantBook = dto.instantBook;
    }

    // Date availability filter
    if (dto.checkIn && dto.checkOut) {
      where.NOT = {
        bookings: {
          some: {
            status: { in: ['CONFIRMED', 'PENDING'] },
            deletedAt: null,
            AND: [
              { checkIn: { lt: dto.checkOut } },
              { checkOut: { gt: dto.checkIn } },
            ],
          },
        },
      };
    }

    const orderBy: any = {};
    switch (dto.sort) {
      case 'price_asc':
        orderBy.basePrice = 'asc';
        break;
      case 'price_desc':
        orderBy.basePrice = 'desc';
        break;
      case 'rating':
        orderBy.ratingAvg = 'desc';
        break;
      case 'newest':
        orderBy.createdAt = 'desc';
        break;
      default:
        orderBy.bookingCount = 'desc';
    }

    const [properties, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        include: {
          media: { where: { isCover: true }, take: 1 },
          amenities: { include: { amenity: true } },
          _count: { select: { reviews: true } },
        },
        orderBy,
        take: dto.limit + 1,
        skip: dto.cursor ? 1 : 0,
        ...(dto.cursor
          ? { cursor: { id: dto.cursor } }
          : {}),
      }),
      dto.limit > 0 ? this.prisma.property.count({ where }) : Promise.resolve(0),
    ]);

    const hasMore = properties.length > dto.limit;
    const items = hasMore ? properties.slice(0, dto.limit) : properties;

    return {
      data: items,
      meta: {
        cursor: items.length > 0 ? items[items.length - 1].id : null,
        hasMore,
        total,
      },
    };
  }

  async softDelete(propertyId: string, userId: string) {
    await this.verifyOwnership(propertyId, userId);

    await this.prisma.property.update({
      where: { id: propertyId },
      data: { deletedAt: new Date() },
    });

    await this.prisma.profile.update({
      where: { userId },
      data: { totalProperties: { decrement: 1 } },
    });

    await this.cache.del(`property:${propertyId}`);
  }

  private async verifyOwnership(propertyId: string, userId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { ownerId: true },
    });

    if (!property) throw new NotFoundException('Propriété introuvable');
    if (property.ownerId !== userId) {
      throw new ForbiddenException('Vous n\'êtes pas le propriétaire');
    }
  }

  private async verifyPublishable(propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        media: true,
        amenities: true,
      },
    });

    if (!property) throw new NotFoundException('Propriété introuvable');

    const errors: string[] = [];
    if (!property.title) errors.push('Titre requis');
    if (!property.description) errors.push('Description requise');
    if (property.media.length === 0) errors.push('Au moins une photo requise');
    if (property.basePrice.isZero()) errors.push('Prix requis');
    if (!property.lat || !property.lng) errors.push('Localisation requise');

    if (errors.length > 0) {
      throw new ForbiddenException({
        code: 'INCOMPLETE_PROPERTY',
        message: 'L\'annonce est incomplète',
        details: errors,
      });
    }
  }

  private async generateUniqueSlug(title: string): Promise<string> {
    const base = slugify(title);
    let slug = base;
    let counter = 0;

    while (await this.prisma.property.findUnique({ where: { slug } })) {
      counter++;
      slug = `${base}-${counter}`;
    }

    return slug;
  }
}
```

```typescript
// modules/properties/dto/create-property.dto.ts
import { z } from 'zod';

export const createPropertySchema = z.object({
  title: z.string().min(10, 'Titre trop court (10 caractères minimum)').max(200),
  description: z.string().min(50, 'Description trop courte').max(5000),
  propertyType: z.enum(['apartment', 'house', 'villa', 'studio', 'room', 'guesthouse']),
  roomType: z.enum(['entire_place', 'private_room', 'shared_room']),
  maxGuests: z.coerce.number().int().min(1).max(50),
  bedrooms: z.coerce.number().int().min(0).max(50),
  beds: z.coerce.number().int().min(0).max(100),
  bathrooms: z.coerce.number().int().min(0).max(50),
  address: z.string().min(5).max(500),
  city: z.string().min(1).max(200),
  country: z.string().min(2).max(2).default('SN'),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  basePrice: z.coerce.number().positive('Le prix doit être positif'),
  cleaningFee: z.coerce.number().min(0).optional(),
  securityDeposit: z.coerce.number().min(0).optional(),
  cancellationPolicy: z.enum(['FLEXIBLE', 'MODERATE', 'STRICT', 'SUPER_STRICT']).default('FLEXIBLE'),
  instantBook: z.boolean().default(false),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/).default('15:00'),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/).default('11:00'),
  amenityIds: z.array(z.string().uuid()).min(1, 'Au moins un équipement').optional(),
});

export type CreatePropertyDto = z.infer<typeof createPropertySchema>;
```

```typescript
// modules/properties/dto/search-property.dto.ts
import { z } from 'zod';

export const searchPropertySchema = z.object({
  query: z.string().optional(),
  city: z.string().optional(),
  checkIn: z.coerce.date().optional(),
  checkOut: z.coerce.date().optional(),
  guests: z.coerce.number().int().min(1).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  propertyType: z.string().optional(),
  amenities: z.array(z.string().uuid()).optional(),
  instantBook: z.coerce.boolean().optional(),
  sort: z.enum(['price_asc', 'price_desc', 'rating', 'newest', 'popular']).default('popular'),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).default(20),
});

export type SearchPropertyDto = z.infer<typeof searchPropertySchema>;
```

---

## 6. Bookings Module

```typescript
// modules/bookings/bookings.module.ts
import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { PropertiesModule } from '../properties/properties.module';
import { PaymentsModule } from '../payments/payments.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [PropertiesModule, PaymentsModule, NotificationsModule],
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
```

```typescript
// modules/bookings/bookings.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CacheService } from '../../core/redis/cache.service';
import { ConfigService } from '../../core/config/config.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { BookingsFilterDto } from './dto/bookings-filter.dto';
import { StripeService } from '../payments/stripe.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BookingStatus } from '@prisma/client';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly stripe: StripeService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(guestId: string, dto: CreateBookingDto) {
    const property = await this.prisma.property.findFirst({
      where: { id: dto.propertyId, status: 'PUBLISHED', deletedAt: null },
    });

    if (!property) {
      throw new NotFoundException('Propriété introuvable ou non publiée');
    }

    if (property.ownerId === guestId) {
      throw new BadRequestException('Vous ne pouvez pas réserver votre propre bien');
    }

    if (dto.guests > property.maxGuests) {
      throw new BadRequestException({
        code: 'TOO_MANY_GUESTS',
        message: `Maximum ${property.maxGuests} voyageurs autorisés`,
      });
    }

    const nights = this.calculateNights(dto.checkIn, dto.checkOut);
    if (nights < property.minNights) {
      throw new BadRequestException({
        code: 'MIN_NIGHTS',
        message: `Séjour minimum: ${property.minNights} nuits`,
      });
    }

    // Verify availability via stored procedure
    const available = await this.checkAvailability(
      dto.propertyId,
      dto.checkIn,
      dto.checkOut,
    );

    if (!available) {
      throw new BadRequestException({
        code: 'DATES_UNAVAILABLE',
        message: 'Ces dates ne sont pas disponibles',
      });
    }

    // Calculate price
    const pricing = await this.calculatePrice(
      dto.propertyId,
      dto.checkIn,
      dto.checkOut,
    );

    // Create booking (PENDING status)
    const booking = await this.prisma.booking.create({
      data: {
        propertyId: dto.propertyId,
        guestId,
        status: 'PENDING',
        checkIn: dto.checkIn,
        checkOut: dto.checkOut,
        guestsCount: dto.guests,
        nightsCount: nights,
        nightlyPrice: pricing.nightlyPrice,
        cleaningFee: pricing.cleaningFee,
        serviceFee: pricing.serviceFee,
        totalAmount: pricing.total,
        currency: 'XOF',
        cancellationPolicy: property.cancellationPolicy,
        guestMessage: dto.message,
      },
      include: {
        property: {
          include: {
            owner: { select: { id: true } },
            media: { where: { isCover: true }, take: 1 },
          },
        },
      },
    });

    // Create Stripe PaymentIntent
    try {
      const paymentIntent = await this.stripe.createPaymentIntent({
        amount: Number(pricing.total),
        currency: 'xof',
        metadata: {
          bookingId: booking.id,
          propertyId: booking.propertyId,
          guestId,
        },
      });

      await this.prisma.payment.create({
        data: {
          bookingId: booking.id,
          status: 'PENDING',
          amount: pricing.total,
          currency: 'XOF',
          fee: pricing.serviceFee,
          netAmount: pricing.total.minus(pricing.serviceFee),
          stripePaymentIntentId: paymentIntent.id,
          type: 'booking',
        },
      });
    } catch (err) {
      // Rollback booking if payment fails
      await this.prisma.booking.delete({ where: { id: booking.id } });
      throw new BadRequestException({
        code: 'PAYMENT_ERROR',
        message: 'Erreur lors de l\'initialisation du paiement',
      });
    }

    // Notify host
    await this.notifications.send({
      userId: booking.property.owner.id,
      type: 'booking_request',
      title: 'Nouvelle demande de réservation',
      body: `Vous avez reçu une demande pour ${nights} nuits`,
      data: { bookingId: booking.id },
    });

    // Invalidate cache
    await this.cache.delPattern(`availability:${dto.propertyId}:*`);

    this.logger.log(`Réservation créée: ${booking.id}`);

    return {
      booking,
      clientSecret: clientSecret,
    };
  }

  async confirm(bookingId: string, hostId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: { select: { ownerId: true } },
        payment: true,
      },
    });

    if (!booking) throw new NotFoundException('Réservation introuvable');
    if (booking.property.ownerId !== hostId) {
      throw new ForbiddenException('Vous n\'êtes pas l\'hôte de cette réservation');
    }
    if (booking.status !== 'PENDING') {
      throw new BadRequestException('Cette réservation ne peut pas être confirmée');
    }

    // Capture the payment
    if (booking.payment?.stripePaymentIntentId) {
      await this.stripe.capturePaymentIntent(booking.payment.stripePaymentIntentId);

      await this.prisma.payment.update({
        where: { id: booking.payment.id },
        data: { status: 'CAPTURED', capturedAt: new Date() },
      });
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      },
      include: {
        property: {
          include: {
            media: { where: { isCover: true }, take: 1 },
          },
        },
        guest: { select: { id: true, profile: { select: { firstName: true } } } },
      },
    });

    // Invalidate availability cache
    await this.invalidateAvailabilityCache(booking.propertyId);

    // Notify guest
    await this.notifications.send({
      userId: booking.guestId,
      type: 'booking_confirmed',
      title: 'Réservation confirmée',
      body: `Votre réservation chez ${booking.property.title} est confirmée`,
      data: { bookingId: booking.id },
    });

    return updated;
  }

  async cancel(
    bookingId: string,
    userId: string,
    reason?: string,
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: { select: { ownerId: true, cancellationPolicy: true } },
        payment: true,
      },
    });

    if (!booking) throw new NotFoundException('Réservation introuvable');

    const isGuest = booking.guestId === userId;
    const isHost = booking.property.ownerId === userId;

    if (!isGuest && !isHost) {
      throw new ForbiddenException('Accès non autorisé');
    }

    if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
      throw new BadRequestException('Cette réservation ne peut pas être annulée');
    }

    // Calculate refund based on cancellation policy
    const refundAmount = this.calculateRefund(
      booking.property.cancellationPolicy,
      booking.checkIn,
      booking.totalAmount,
    );

    // Process refund via Stripe
    if (booking.payment?.stripePaymentIntentId && refundAmount > 0) {
      if (booking.payment.status === 'CAPTURED') {
        await this.stripe.refundPayment(
          booking.payment.stripePaymentIntentId,
          Number(refundAmount),
        );
      } else {
        await this.stripe.cancelPaymentIntent(booking.payment.stripePaymentIntentId);
      }
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelledBy: isGuest ? 'guest' : 'host',
        cancellationReason: reason,
        refundAmount,
      },
    });

    if (booking.payment) {
      await this.prisma.payment.update({
        where: { id: booking.payment.id },
        data: {
          status: refundAmount >= booking.totalAmount ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
          refundedAt: new Date(),
          refundAmount,
        },
      });
    }

    await this.invalidateAvailabilityCache(booking.propertyId);

    this.logger.log(`Réservation annulée: ${bookingId} - remboursement: ${refundAmount}`);

    return updated;
  }

  async complete(bookingId: string) {
    // Called by cron job, day after checkout
    const booking = await this.prisma.booking.update({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });

    // Update host statistics
    await this.prisma.property.update({
      where: { id: booking.propertyId },
      data: {
        bookingCount: { increment: 1 },
        lastBookedAt: new Date(),
      },
    });

    await this.prisma.profile.update({
      where: { userId: booking.guestId },
      data: { totalTrips: { increment: 1 } },
    });

    // Schedule payout to host (7 days later)
    await this.scheduleHostPayout(bookingId);

    return booking;
  }

  async findByUser(userId: string, role: 'guest' | 'host', filters: BookingsFilterDto) {
    const where: any = role === 'guest'
      ? { guestId: userId }
      : { property: { ownerId: userId } };

    if (filters.status) where.status = filters.status;
    where.deletedAt = null;

    const bookings = await this.prisma.booking.findMany({
      where,
      include: {
        property: {
          select: {
            id: true,
            title: true,
            slug: true,
            city: true,
            media: { where: { isCover: true }, take: 1 },
          },
        },
        guest: {
          select: {
            id: true,
            profile: { select: { firstName: true, lastName: true, avatarUrl: true } },
          },
        },
        review: { select: { id: true, status: true } },
      },
      orderBy: { createdAt: filters.order || 'desc' },
      take: (filters.limit || 20) + 1,
      ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
    });

    const hasMore = bookings.length > (filters.limit || 20);
    const items = hasMore ? bookings.slice(0, filters.limit || 20) : bookings;

    return {
      data: items.map(this.sanitizeBooking),
      meta: {
        cursor: items.length > 0 ? items[items.length - 1].id : null,
        hasMore,
      },
    };
  }

  async findById(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, deletedAt: null },
      include: {
        property: {
          include: {
            media: true,
            owner: {
              select: {
                id: true,
                profile: {
                  select: {
                    firstName: true,
                    avatarUrl: true,
                    phone: true,
                  },
                },
              },
            },
          },
        },
        payment: true,
        review: true,
        guest: {
          select: {
            id: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    });

    if (!booking) throw new NotFoundException('Réservation introuvable');

    const isGuest = booking.guestId === userId;
    const isHost = booking.property.ownerId === userId;

    if (!isGuest && !isHost) {
      throw new ForbiddenException('Accès non autorisé');
    }

    return booking;
  }

  private async checkAvailability(
    propertyId: string,
    checkIn: Date,
    checkOut: Date,
  ): Promise<boolean> {
    // Use PostgreSQL function for atomic check
    const result: any = await this.prisma.$queryRaw`
      SELECT is_available FROM check_booking_availability(
        ${propertyId}::uuid,
        ${checkIn}::date,
        ${checkOut}::date
      )
    `;
    return result[0]?.is_available ?? false;
  }

  private async calculatePrice(
    propertyId: string,
    checkIn: Date,
    checkOut: Date,
  ) {
    const result: any = await this.prisma.$queryRaw`
      SELECT * FROM calculate_booking_price(
        ${propertyId}::uuid,
        ${checkIn}::date,
        ${checkOut}::date,
        1
      )
    `;
    return result[0];
  }

  private calculateNights(checkIn: Date, checkOut: Date): number {
    return Math.ceil(
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24),
    );
  }

  private calculateRefund(
    policy: string,
    checkIn: Date,
    totalAmount: any,
  ): number {
    const daysUntilCheckIn = Math.ceil(
      (checkIn.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
    const total = Number(totalAmount);

    switch (policy) {
      case 'FLEXIBLE':
        if (daysUntilCheckIn >= 1) return total;
        return total * 0.5;
      case 'MODERATE':
        if (daysUntilCheckIn >= 5) return total;
        if (daysUntilCheckIn >= 1) return total * 0.5;
        return 0;
      case 'STRICT':
        if (daysUntilCheckIn >= 7) return total * 0.5;
        if (daysUntilCheckIn >= 1) return total * 0.25;
        return 0;
      default:
        return 0;
    }
  }

  private async scheduleHostPayout(bookingId: string) {
    const sevenDaysLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    // BullMQ job scheduling would go here
    this.logger.log(`Payout programmé pour ${bookingId} le ${sevenDaysLater}`);
  }

  private async invalidateAvailabilityCache(propertyId: string) {
    await this.cache.delPattern(`availability:${propertyId}:*`);
    await this.cache.delPattern(`property:${propertyId}`);
  }

  private sanitizeBooking(booking: any) {
    return booking;
  }
}
```

---

## 7. Payments Module (Stripe)

```typescript
// modules/payments/payments.module.ts
import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { StripeService } from './stripe.service';
import { PaymentsService } from './payments.service';

@Module({
  controllers: [PaymentsController],
  providers: [StripeService, PaymentsService],
  exports: [StripeService, PaymentsService],
})
export class PaymentsModule {}
```

```typescript
// modules/payments/stripe.service.ts
import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import Stripe from 'stripe';
import { ConfigService } from '../../core/config/config.service';

@Injectable()
export class StripeService {
  private readonly logger = new Logger(StripeService.name);
  private readonly stripe: Stripe;

  constructor(config: ConfigService) {
    const secretKey = config.get<string>('STRIPE_SECRET_KEY');
    if (!secretKey) {
      this.logger.warn('STRIPE_SECRET_KEY non configurée — mode mock');
    }
    this.stripe = new Stripe(secretKey || 'sk_test_placeholder', {
      apiVersion: '2024-11-20.acacia',
      typescript: true,
    });
  }

  async createPaymentIntent(params: {
    amount: number;
    currency: string;
    metadata: Record<string, string>;
    customerId?: string;
    paymentMethodId?: string;
  }) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: params.amount,
        currency: params.currency,
        metadata: params.metadata,
        customer: params.customerId,
        payment_method: params.paymentMethodId,
        automatic_payment_methods: { enabled: true },
      });

      return paymentIntent;
    } catch (err: any) {
      this.logger.error('Stripe createPaymentIntent failed:', err.message);
      throw new BadRequestException({
        code: 'STRIPE_ERROR',
        message: 'Erreur de paiement',
      });
    }
  }

  async capturePaymentIntent(paymentIntentId: string) {
    try {
      return await this.stripe.paymentIntents.capture(paymentIntentId);
    } catch (err: any) {
      this.logger.error('Stripe capture failed:', err.message);
      throw new BadRequestException({
        code: 'CAPTURE_ERROR',
        message: 'Erreur lors de la capture du paiement',
      });
    }
  }

  async refundPayment(paymentIntentId: string, amount?: number) {
    try {
      return await this.stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined,
      });
    } catch (err: any) {
      this.logger.error('Stripe refund failed:', err.message);
      throw new BadRequestException({
        code: 'REFUND_ERROR',
        message: 'Erreur lors du remboursement',
      });
    }
  }

  async cancelPaymentIntent(paymentIntentId: string) {
    try {
      return await this.stripe.paymentIntents.cancel(paymentIntentId);
    } catch (err: any) {
      this.logger.error('Stripe cancel failed:', err.message);
    }
  }

  async createCustomer(email: string, name: string) {
    return this.stripe.customers.create({ email, name });
  }

  async constructWebhookEvent(payload: Buffer, signature: string, secret: string) {
    return this.stripe.webhooks.constructEvent(payload, signature, secret);
  }
}
```

```typescript
// modules/payments/webhooks.controller.ts
import {
  Controller,
  Post,
  Headers,
  Req,
  HttpCode,
  Logger,
} from '@nestjs/common';
import { Request } from 'express';
import { StripeService } from './stripe.service';
import { ConfigService } from '../../core/config/config.service';
import { PrismaService } from '../../core/database/prisma.service';
import { Public } from '../../core/decorators/public.decorator';

@Controller({ path: 'webhooks', version: '1' })
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);

  constructor(
    private readonly stripe: StripeService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Post('stripe')
  @HttpCode(200)
  async handleStripeWebhook(
    @Req() req: Request,
    @Headers('stripe-signature') signature: string,
  ) {
    const secret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!secret) return { received: true };

    const event = this.stripe.constructWebhookEvent(
      req.body,
      signature,
      secret,
    );

    this.logger.log(`Stripe webhook: ${event.type}`);

    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSucceeded(event.data.object as any);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailed(event.data.object as any);
        break;
      case 'charge.dispute.created':
        await this.handleDispute(event.data.object as any);
        break;
    }

    return { received: true };
  }

  private async handlePaymentSucceeded(paymentIntent: any) {
    await this.prisma.payment.update({
      where: { stripePaymentIntentId: paymentIntent.id },
      data: { status: 'AUTHORIZED', authorizedAt: new Date() },
    });
  }

  private async handlePaymentFailed(paymentIntent: any) {
    await this.prisma.payment.update({
      where: { stripePaymentIntentId: paymentIntent.id },
      data: { status: 'FAILED', failedAt: new Date(), failureReason: paymentIntent.last_payment_error?.message },
    });

    // Cancel associated booking
    const payment = await this.prisma.payment.findUnique({
      where: { stripePaymentIntentId: paymentIntent.id },
    });
    if (payment) {
      await this.prisma.booking.update({
        where: { id: payment.bookingId },
        data: { status: 'CANCELLED', cancelledAt: new Date(), cancelledBy: 'system' },
      });
    }
  }

  private async handleDispute(charge: any) {
    const payment = await this.prisma.payment.findUnique({
      where: { stripeChargeId: charge.id },
    });
    if (payment) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'DISPUTED' },
      });
      await this.prisma.booking.update({
        where: { id: payment.bookingId },
        data: { status: 'DISPUTED' },
      });
    }
  }
}
```

---

## 8. Reviews Module

```typescript
// modules/reviews/reviews.module.ts
import { Module } from '@nestjs/common';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';

@Module({
  controllers: [ReviewsController],
  providers: [ReviewsService],
  exports: [ReviewsService],
})
export class ReviewsModule {}
```

```typescript
// modules/reviews/reviews.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(authorId: string, dto: CreateReviewDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: { property: true, review: true },
    });

    if (!booking) throw new NotFoundException('Réservation introuvable');

    if (booking.guestId !== authorId) {
      throw new ForbiddenException('Seul le voyageur peut laisser un avis');
    }

    if (booking.status !== 'COMPLETED') {
      throw new BadRequestException('Le séjour doit être terminé pour laisser un avis');
    }

    if (booking.review) {
      throw new BadRequestException('Un avis a déjà été laissé pour cette réservation');
    }

    // 14-day window check
    const daysSinceCheckout = Math.ceil(
      (Date.now() - booking.checkOut.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (daysSinceCheckout > 14) {
      throw new BadRequestException('Délai de 14 jours dépassé pour laisser un avis');
    }

    const review = await this.prisma.review.create({
      data: {
        bookingId: dto.bookingId,
        authorId,
        targetId: booking.property.ownerId,
        propertyId: booking.propertyId,
        reviewType: 'guest_to_property',
        status: 'PUBLISHED',
        accuracy: dto.accuracy,
        communication: dto.communication,
        cleanliness: dto.cleanliness,
        location: dto.location,
        checkIn: dto.checkIn,
        value: dto.value,
        overallRating: dto.overallRating,
        title: dto.title,
        comment: dto.comment,
        publishedAt: new Date(),
        isPublished: true,
      },
    });

    // Update property rating
    await this.updatePropertyRating(booking.propertyId);

    return review;
  }

  async reply(reviewId: string, hostId: string, reply: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      include: { property: true },
    });

    if (!review) throw new NotFoundException('Avis introuvable');
    if (review.property.ownerId !== hostId) {
      throw new ForbiddenException('Vous n\'êtes pas l\'hôte de cette annonce');
    }
    if (review.hostReply) {
      throw new BadRequestException('Vous avez déjà répondu à cet avis');
    }

    return this.prisma.review.update({
      where: { id: reviewId },
      data: {
        hostReply: reply,
        hostRepliedAt: new Date(),
      },
    });
  }

  async findByProperty(propertyId: string, cursor?: string, limit = 10) {
    const reviews = await this.prisma.review.findMany({
      where: {
        propertyId,
        status: 'PUBLISHED',
        deletedAt: null,
      },
      include: {
        author: {
          select: {
            profile: { select: { firstName: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = reviews.length > limit;
    const items = hasMore ? reviews.slice(0, limit) : reviews;

    return {
      data: items,
      meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore },
    };
  }

  async findByUser(targetId: string) {
    return this.prisma.review.findMany({
      where: { targetId, status: 'PUBLISHED', deletedAt: null },
      include: {
        author: {
          select: {
            profile: { select: { firstName: true, avatarUrl: true } },
          },
        },
        property: { select: { id: true, title: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async updatePropertyRating(propertyId: string) {
    const result = await this.prisma.review.aggregate({
      where: { propertyId, status: 'PUBLISHED', deletedAt: null },
      _avg: { overallRating: true },
      _count: true,
    });

    await this.prisma.property.update({
      where: { id: propertyId },
      data: {
        ratingAvg: result._avg.overallRating,
        reviewCount: result._count,
      },
    });

    // Update host average rating
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { ownerId: true },
    });

    if (property) {
      const hostAvg = await this.prisma.review.aggregate({
        where: {
          targetId: property.ownerId,
          status: 'PUBLISHED',
          deletedAt: null,
        },
        _avg: { overallRating: true },
        _count: true,
      });

      await this.prisma.profile.update({
        where: { userId: property.ownerId },
        data: {
          averageRating: hostAvg._avg.overallRating,
          totalReviews: hostAvg._count,
        },
      });
    }
  }
}
```

---

## 9. Messages Module

```typescript
// modules/messages/messages.module.ts
import { Module } from '@nestjs/common';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { MessagesGateway } from './messages.gateway';

@Module({
  controllers: [MessagesController],
  providers: [MessagesService, MessagesGateway],
  exports: [MessagesService],
})
export class MessagesModule {}
```

```typescript
// modules/messages/messages.service.ts
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateConversation(
    propertyId: string,
    guestId: string,
    hostId: string,
    bookingId?: string,
  ) {
    // Check existing conversation
    const existing = await this.prisma.conversation.findFirst({
      where: {
        propertyId,
        ownerId: hostId,
        participantId: guestId,
        deletedAt: null,
      },
    });

    if (existing) return existing;

    // Create new
    return this.prisma.conversation.create({
      data: {
        propertyId,
        ownerId: hostId,
        participantId: guestId,
        bookingId,
      },
    });
  }

  async sendMessage(senderId: string, dto: SendMessageDto) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: dto.conversationId },
    });

    if (!conversation) throw new NotFoundException('Conversation introuvable');

    const isParticipant =
      conversation.ownerId === senderId ||
      conversation.participantId === senderId;

    if (!isParticipant) {
      throw new ForbiddenException('Vous ne participez pas à cette conversation');
    }

    const message = await this.prisma.message.create({
      data: {
        conversationId: dto.conversationId,
        senderId,
        content: dto.content,
        messageType: dto.messageType || 'text',
      },
      include: {
        sender: {
          select: {
            id: true,
            profile: { select: { firstName: true, avatarUrl: true } },
          },
        },
      },
    });

    // Update conversation metadata
    const isOwner = conversation.ownerId === senderId;
    await this.prisma.conversation.update({
      where: { id: dto.conversationId },
      data: {
        lastMessageAt: new Date(),
        lastMessageContent: dto.content,
        lastMessageSenderId: senderId,
        ...(isOwner
          ? { participantUnreadCount: { increment: 1 } }
          : { ownerUnreadCount: { increment: 1 } }),
      },
    });

    return message;
  }

  async getConversations(userId: string, cursor?: string, limit = 20) {
    const conversations = await this.prisma.conversation.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { participantId: userId },
        ],
        deletedAt: null,
      },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            slug: true,
            media: { where: { isCover: true }, take: 1 },
          },
        },
        owner: {
          select: {
            id: true,
            profile: { select: { firstName: true, avatarUrl: true } },
          },
        },
        participant: {
          select: {
            id: true,
            profile: { select: { firstName: true, avatarUrl: true } },
          },
        },
        _count: { select: { messages: true } },
      },
      orderBy: { lastMessageAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = conversations.length > limit;
    const items = hasMore ? conversations.slice(0, limit) : conversations;

    return {
      data: items.map((conv) => ({
        ...conv,
        unreadCount:
          conv.ownerId === userId
            ? conv.ownerUnreadCount
            : conv.participantUnreadCount,
      })),
      meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore },
    };
  }

  async getMessages(
    conversationId: string,
    userId: string,
    cursor?: string,
    limit = 50,
  ) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) throw new NotFoundException('Conversation introuvable');

    if (conversation.ownerId !== userId && conversation.participantId !== userId) {
      throw new ForbiddenException('Accès non autorisé');
    }

    const messages = await this.prisma.message.findMany({
      where: { conversationId, deletedAt: null },
      include: {
        sender: {
          select: {
            id: true,
            profile: { select: { firstName: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = messages.length > limit;
    const items = hasMore ? messages.slice(0, limit) : messages;

    // Mark as read
    const isOwner = conversation.ownerId === userId;
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        ...(isOwner ? { ownerUnreadCount: 0 } : { participantUnreadCount: 0 }),
      },
    });

    // Mark individual messages as read
    await this.prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt: new Date() },
    });

    return {
      data: items.reverse(),
      meta: { cursor: items.length > 0 ? items[0].id : null, hasMore },
    };
  }

  async markAsRead(conversationId: string, userId: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) throw new NotFoundException('Conversation introuvable');

    const isOwner = conversation.ownerId === userId;
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        ...(isOwner ? { ownerUnreadCount: 0 } : { participantUnreadCount: 0 }),
      },
    });

    await this.prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt: new Date() },
    });
  }
}
```

```typescript
// modules/messages/messages.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { SendMessageDto } from './dto/send-message.dto';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '../../core/config/config.service';

@WebSocketGateway({
  namespace: '/ws',
  cors: { origin: '*', credentials: true },
})
export class MessagesGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(MessagesGateway.name);
  private readonly userSockets = new Map<string, Set<string>>();

  constructor(
    private readonly messagesService: MessagesService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token || client.handshake.query.token;
      const payload = this.jwtService.verify(token, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      });

      (client as any).user = payload;

      // Track socket
      if (!this.userSockets.has(payload.sub)) {
        this.userSockets.set(payload.sub, new Set());
      }
      this.userSockets.get(payload.sub)!.add(client.id);

      // Join user to their room
      client.join(`user:${payload.sub}`);

      this.logger.log(`WebSocket connecté: ${payload.sub}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const user = (client as any).user;
    if (user) {
      this.userSockets.get(user.sub)?.delete(client.id);
      if (this.userSockets.get(user.sub)?.size === 0) {
        this.userSockets.delete(user.sub);
      }
    }
  }

  @SubscribeMessage('send:message')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: SendMessageDto,
  ) {
    const user = (client as any).user;
    if (!user) throw new WsException('Non authentifié');

    const message = await this.messagesService.sendMessage(user.sub, data);

    // Emit to conversation participants
    const conversation = await this.messagesService['prisma'].conversation.findUnique({
      where: { id: data.conversationId },
    });

    if (conversation) {
      this.server.to(`user:${conversation.ownerId}`).emit('new:message', message);
      this.server.to(`user:${conversation.participantId}`).emit('new:message', message);
    }

    return { event: 'message:sent', data: message };
  }

  @SubscribeMessage('conversation:join')
  handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() conversationId: string,
  ) {
    client.join(`conversation:${conversationId}`);
  }

  @SubscribeMessage('conversation:leave')
  handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() conversationId: string,
  ) {
    client.leave(`conversation:${conversationId}`);
  }
}
```

```typescript
// modules/messages/dto/send-message.dto.ts
import { z } from 'zod';

export const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().min(1, 'Message vide').max(5000),
  messageType: z.enum(['text', 'image']).default('text'),
});

export type SendMessageDto = z.infer<typeof sendMessageSchema>;
```

---

## 10. Notifications Module

```typescript
// modules/notifications/notifications.module.ts
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { EmailService } from './email.service';
import { NotificationProcessor } from './notification.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'notifications',
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    }),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, EmailService, NotificationProcessor],
  exports: [NotificationsService],
})
export class NotificationsModule {}
```

```typescript
// modules/notifications/notifications.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../core/database/prisma.service';
import { RedisService } from '../../core/redis/redis.service';

interface SendNotificationParams {
  userId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectQueue('notifications') private readonly notificationQueue: Queue,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async send(params: SendNotificationParams) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        body: params.body,
        data: params.data || {},
        priority: params.priority || 'NORMAL',
        channel: 'IN_APP',
      },
    });

    // Queue channel-specific deliveries
    await this.notificationQueue.add('deliver', {
      notificationId: notification.id,
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      data: params.data,
    });

    return notification;
  }

  async findByUser(userId: string, cursor?: string, limit = 20) {
    const notifications = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = notifications.length > limit;
    const items = hasMore ? notifications.slice(0, limit) : notifications;

    // Get unread count
    const unreadCount = await this.prisma.notification.count({
      where: { userId, readAt: null },
    });

    return {
      data: items,
      meta: {
        cursor: items.length > 0 ? items[items.length - 1].id : null,
        hasMore,
        unreadCount,
      },
    };
  }

  async markAsRead(notificationId: string, userId: string) {
    await this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
```

```typescript
// modules/notifications/notification.processor.ts
import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { EmailService } from './email.service';
import { RedisService } from '../../core/redis/redis.service';
import { PrismaService } from '../../core/database/prisma.service';

@Processor('notifications', {
  concurrency: 5,
  limiter: { max: 10, duration: 1000 },
})
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {
    super();
  }

  async process(job: Job<{
    notificationId: string;
    userId: string;
    type: string;
    title: string;
    body: string;
    data?: Record<string, unknown>;
  }>) {
    const { userId, title, body, data } = job.data;

    // Get user preferences
    const prefs = await this.prisma.notificationPreference.findUnique({
      where: { userId },
    });

    if (!prefs) return;

    // Send email if enabled
    if (prefs.bookingUpdatesEmail && job.data.type.startsWith('booking')) {
      await this.emailService.send({
        to: userId,
        subject: title,
        body,
        data: data as any,
      });
    }

    // Push notification (via WebSocket if connected)
    await this.redis.pubSubClient.publish(
      `notification:${userId}`,
      JSON.stringify({ title, body, type: job.data.type, data }),
    );

    await this.prisma.notification.update({
      where: { id: job.data.notificationId },
      data: { deliveredAt: new Date() },
    });

    this.logger.debug(`Notification délivrée à ${userId}: ${job.data.type}`);
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    this.logger.debug(`Notification job ${job.id} complété`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, err: Error) {
    this.logger.error(`Notification job ${job.id} échoué: ${err.message}`);
  }
}
```

---

## 11. Admin Module

```typescript
// modules/admin/admin.module.ts
import { Module } from '@nestjs/common';
import { AdminUsersController } from './controllers/admin-users.controller';
import { AdminPropertiesController } from './controllers/admin-properties.controller';
import { AdminDisputesController } from './controllers/admin-disputes.controller';
import { AdminAnalyticsController } from './controllers/admin-analytics.controller';
import { AdminService } from './admin.service';
import { AdminDisputesService } from './admin-disputes.service';
import { AdminAnalyticsService } from './admin-analytics.service';

@Module({
  controllers: [
    AdminUsersController,
    AdminPropertiesController,
    AdminDisputesController,
    AdminAnalyticsController,
  ],
  providers: [AdminService, AdminDisputesService, AdminAnalyticsService],
})
export class AdminModule {}
```

```typescript
// modules/admin/controllers/admin-users.controller.ts
import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { AdminService } from '../admin.service';
import { Roles } from '../../../core/decorators/roles.decorator';
import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../../core/pipes/zod-validation.pipe';
import { z } from 'zod';
import { UserRole } from '@prisma/client';

const updateUserRoleSchema = z.object({
  role: z.nativeEnum(UserRole),
});

const suspendUserSchema = z.object({
  reason: z.string().min(10),
  durationHours: z.coerce.number().int().min(1).max(8760).optional(),
});

@Controller({ path: 'admin/users', version: '1' })
@Roles('ADMIN', 'SUPER_ADMIN')
export class AdminUsersController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  async listUsers(
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: number,
    @Query('role') role?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.listUsers({ cursor, limit, role, search });
  }

  @Get(':id')
  async getUser(@Param('id') id: string) {
    return this.adminService.getUser(id);
  }

  @Patch(':id/role')
  async updateRole(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateUserRoleSchema)) dto: any,
    @CurrentUser('sub') adminId: string,
  ) {
    return this.adminService.updateUserRole(id, dto.role, adminId);
  }

  @Post(':id/suspend')
  async suspendUser(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(suspendUserSchema)) dto: any,
    @CurrentUser('sub') adminId: string,
  ) {
    return this.adminService.suspendUser(id, dto.reason, dto.durationHours, adminId);
  }

  @Post(':id/ban')
  async banUser(
    @Param('id') id: string,
    @Body('reason') reason: string,
    @CurrentUser('sub') adminId: string,
  ) {
    return this.adminService.banUser(id, reason, adminId);
  }
}
```

```typescript
// modules/admin/admin.service.ts
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { CacheService } from '../../core/redis/cache.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async listUsers(filters: {
    cursor?: string;
    limit?: number;
    role?: string;
    search?: string;
  }) {
    const where: any = { deletedAt: null };
    if (filters.role) where.role = filters.role;
    if (filters.search) {
      where.OR = [
        { email: { contains: filters.search, mode: 'insensitive' } },
        { profile: { firstName: { contains: filters.search, mode: 'insensitive' } } },
        { profile: { lastName: { contains: filters.search, mode: 'insensitive' } } },
      ];
    }

    const users = await this.prisma.user.findMany({
      where,
      include: { profile: true },
      orderBy: { createdAt: 'desc' },
      take: (filters.limit || 20) + 1,
      ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
    });

    const hasMore = users.length > (filters.limit || 20);
    const items = hasMore ? users.slice(0, filters.limit || 20) : users;

    return {
      data: items.map(({ passwordHash, ...u }) => u),
      meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore },
    };
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        properties: { where: { deletedAt: null } },
        _count: { select: { bookingsAsGuest: true, reviewsAuthored: true } },
      },
    });

    if (!user) throw new NotFoundException('Utilisateur introuvable');
    const { passwordHash, ...rest } = user;
    return rest;
  }

  async updateUserRole(userId: string, role: UserRole, adminId: string) {
    if (role === 'SUPER_ADMIN') {
      throw new ForbiddenException('Le rôle SUPER_ADMIN ne peut pas être attribué');
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { role },
    });

    await this.logAction({
      moderatorId: adminId,
      actionType: 'update_role',
      targetUserId: userId,
      reason: `Rôle changé en ${role}`,
    });

    this.logger.log(`Rôle modifié: ${userId} → ${role}`);
    return user;
  }

  async suspendUser(userId: string, reason: string, durationHours: number | undefined, adminId: string) {
    const lockedUntil = durationHours
      ? new Date(Date.now() + durationHours * 60 * 60 * 1000)
      : new Date(Date.now() + 24 * 60 * 60 * 1000); // Default 24h

    await this.prisma.user.update({
      where: { id: userId },
      data: { lockedUntil },
    });

    await this.logAction({
      moderatorId: adminId,
      actionType: 'suspend_user',
      targetUserId: userId,
      reason,
      details: { durationHours, lockedUntil },
    });

    await this.cache.del(`user:${userId}`);

    this.logger.log(`Utilisateur suspendu: ${userId} (${durationHours}h)`);
  }

  async banUser(userId: string, reason: string, adminId: string) {
    // Ban = soft delete + suspend indefinitely
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        deletedAt: new Date(),
        lockedUntil: new Date('2099-12-31'),
      },
    });

    // Unpublish all their properties
    await this.prisma.property.updateMany({
      where: { ownerId: userId },
      data: { status: 'SUSPENDED', deletedAt: new Date() },
    });

    await this.logAction({
      moderatorId: adminId,
      actionType: 'ban_user',
      targetUserId: userId,
      reason,
    });

    await this.cache.del(`user:${userId}`);

    this.logger.log(`Utilisateur banni: ${userId}`);
  }

  async listProperties(filters: {
    cursor?: string;
    limit?: number;
    status?: string;
  }) {
    const where: any = {};
    if (filters.status) where.status = filters.status;

    const properties = await this.prisma.property.findMany({
      where,
      include: {
        owner: { select: { id: true, email: true, profile: { select: { firstName: true, lastName: true } } } },
        media: { where: { isCover: true }, take: 1 },
        _count: { select: { bookings: true, reports: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: (filters.limit || 20) + 1,
      ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
    });

    const hasMore = properties.length > (filters.limit || 20);
    const items = hasMore ? properties.slice(0, filters.limit || 20) : properties;

    return {
      data: items,
      meta: { cursor: items.length > 0 ? items[items.length - 1].id : null, hasMore },
    };
  }

  async moderateProperty(propertyId: string, action: 'publish' | 'suspend' | 'reject', reason: string, adminId: string) {
    const statusMap = { publish: 'PUBLISHED', suspend: 'SUSPENDED', reject: 'REJECTED' };

    await this.prisma.property.update({
      where: { id: propertyId },
      data: { status: statusMap[action] as any },
    });

    await this.logAction({
      moderatorId: adminId,
      actionType: `${action}_property`,
      targetPropertyId: propertyId,
      reason,
    });

    await this.cache.delPattern(`property:${propertyId}`);

    this.logger.log(`Propriété ${action}: ${propertyId}`);
  }

  private async logAction(params: {
    moderatorId: string;
    actionType: string;
    targetUserId?: string;
    targetPropertyId?: string;
    targetBookingId?: string;
    targetReviewId?: string;
    reason: string;
    details?: any;
  }) {
    await this.prisma.moderationAction.create({
      data: {
        moderatorId: params.moderatorId,
        actionType: params.actionType,
        targetUserId: params.targetUserId,
        targetPropertyId: params.targetPropertyId,
        targetBookingId: params.targetBookingId,
        targetReviewId: params.targetReviewId,
        reason: params.reason,
        details: params.details || {},
      },
    });
  }
}
```

---

## 12. App Bootstrap

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { APP_GUARD, APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';

// Core
import { AppConfigModule } from './core/config/config.module';
import { DatabaseModule } from './core/database/database.module';
import { RedisModule } from './core/redis/redis.module';
import { GlobalExceptionFilter } from './core/filters/http-exception.filter';
import { PrismaClientExceptionFilter } from './core/filters/prisma-exception.filter';
import { TransformInterceptor } from './core/interceptors/transform.interceptor';
import { LoggingInterceptor } from './core/interceptors/logging.interceptor';
import { JwtAuthGuard } from './core/guards/jwt-auth.guard';
import { RolesGuard } from './core/guards/roles.guard';
import { ConfigService } from './core/config/config.service';

// Modules
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { PropertiesModule } from './modules/properties/properties.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { MessagesModule } from './modules/messages/messages.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { AdminModule } from './modules/admin/admin.module';
import { SearchModule } from './modules/search/search.module';
import { MediaModule } from './modules/media/media.module';
import { WishlistsModule } from './modules/wishlists/wishlists.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';

@Module({
  imports: [
    // Core
    AppConfigModule,
    DatabaseModule,
    RedisModule,

    // Rate limiting
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: config.get<number>('THROTTLE_TTL'),
            limit: config.get<number>('THROTTLE_LIMIT'),
          },
        ],
      }),
    }),

    // Queue
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          url: config.get<string>('REDIS_URL'),
          db: 3,
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
        },
      }),
    }),

    // Feature modules
    AuthModule,
    UsersModule,
    PropertiesModule,
    BookingsModule,
    PaymentsModule,
    ReviewsModule,
    MessagesModule,
    NotificationsModule,
    AdminModule,
    SearchModule,
    MediaModule,
    WishlistsModule,
    WebhooksModule,
  ],

  providers: [
    // Global guards
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },

    // Global filters
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_FILTER, useClass: PrismaClientExceptionFilter },

    // Global interceptors
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
  ],
})
export class AppModule {}
```

```typescript
// main.ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType, Logger } from '@nestjs/common';
import { ConfigService } from './core/config/config.service';
import { AppModule } from './app.module';
import * as cookieParser from 'cookie-parser';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    snapshot: true,
  });

  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Security
  app.use(helmet());
  app.use(cookieParser());

  // CORS
  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['X-Request-Id'],
  });

  // API Versioning (URI-based for simplicity)
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
    prefix: 'api/v',
  });

  // Global prefix
  app.setGlobalPrefix(config.get<string>('API_PREFIX'), {
    exclude: ['health', 'webhooks/stripe'],
  });

  // Body limit
  app.useBodyParser('json', { limit: config.get<string>('API_BODY_LIMIT') });

  // Swagger
  if (config.isDev) {
    const { SwaggerModule, DocumentBuilder } = await import('@nestjs/swagger');
    const docConfig = new DocumentBuilder()
      .setTitle('Reservation App API')
      .setDescription('API de la plateforme de location touristique')
      .setVersion('1.0')
      .addBearerAuth()
      .addCookieAuth('accessToken')
      .build();
    const document = SwaggerModule.createDocument(app, docConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  // Health check
  app.getHttpAdapter().get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  const port = config.get<number>('PORT');
  await app.listen(port);

  logger.log(`🚀 API démarrée sur http://localhost:${port}/api/v1`);
  logger.log(`📖 Documentation: http://localhost:${port}/api/docs`);
  logger.log(`❤️  Health: http://localhost:${port}/health`);
}

bootstrap().catch((err) => {
  console.error('Échec au démarrage:', err);
  process.exit(1);
});
```

---

## 13. Résumé de l'Architecture

| Aspect | Décision | Détail |
|---|---|---|
| **Structure** | Feature modules | 13 modules métier + core cross-cutting |
| **Validation** | Zod Pipes | Schémas partagés, validation automatique |
| **Auth** | JWT + OAuth2 | Access 15m, Refresh 7d, Redis blacklist |
| **RBAC** | Decorators + Guards | `@Roles('ADMIN')`, hierarchical |
| **Persistence** | Prisma Service | Global singleton, soft-delete helpers |
| **Cache** | Cache Service | Cache-aside, invalidation pattern |
| **Queue** | BullMQ | Notifications, emails, image processing |
| **Real-time** | Socket.IO | Messaging, notification push |
| **Docs** | Swagger/OpenAPI | Auto-généré en développement |
| **Security** | Helmet + Throttler | CORS, rate limiting, cookie-parser |
| **Error handling** | Global filters | Prisma errors → HTTP codes |
| **Response** | Interceptor | Uniforme `{ success, data, meta }` |

---

*Document généré pour le projet reservation-app*  
*Winston — Architecte Système | 2026-05-14*
