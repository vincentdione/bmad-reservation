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
