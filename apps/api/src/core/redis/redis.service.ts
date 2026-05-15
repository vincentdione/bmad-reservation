import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { ConfigService } from '../config/config.service';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;
  private readonly _cache: Redis;
  private readonly _session: Redis;
  private readonly _rateLimit: Redis;
  private readonly _queue: Redis;
  private readonly _pubSub: Redis;

  constructor(config: ConfigService) {
    const url = config.get<string>('REDIS_URL');
    const opts = { lazyConnect: true, retryStrategy: (times: number) => Math.min(times * 100, 3000) };

    this.client = new Redis(url, opts);
    this._cache = new Redis(url, { ...opts, db: 0 });
    this._session = new Redis(url, { ...opts, db: 1 });
    this._rateLimit = new Redis(url, { ...opts, db: 2 });
    this._queue = new Redis(url, { ...opts, db: 3 });
    this._pubSub = new Redis(url, { ...opts, db: 4 });

    this.client.on('error', (err) => this.logger.error('Redis:', err.message));
    this.client.on('connect', () => this.logger.log('Redis connecté'));
  }

  get cacheClient(): Redis { return this._cache; }
  get sessionClient(): Redis { return this._session; }
  get rateLimitClient(): Redis { return this._rateLimit; }
  get queueClient(): Redis { return this._queue; }
  get pubSubClient(): Redis { return this._pubSub; }

  async onModuleDestroy() {
    await Promise.all([
      this.client.quit(),
      this._cache.quit(),
      this._session.quit(),
      this._rateLimit.quit(),
      this._queue.quit(),
      this._pubSub.quit(),
    ]);
  }
}
