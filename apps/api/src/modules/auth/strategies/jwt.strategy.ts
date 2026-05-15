import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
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

  async validate(req: Request, payload: JwtPayload) {
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
    if (!token) throw new UnauthorizedException();

    const payloadPart = JSON.parse(
      Buffer.from(token.split('.')[1]!, 'base64').toString(),
    );
    const isBlacklisted = await this.redis.sessionClient.get(
      `blacklist:${payloadPart.jti}`,
    );
    if (isBlacklisted) {
      throw new UnauthorizedException({ code: 'TOKEN_REVOKED', message: 'Token révoqué' });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub, deletedAt: null },
      select: { id: true, email: true, role: true, isVerified: true },
    });

    if (!user) throw new UnauthorizedException('Utilisateur introuvable');
    return { ...user, sub: user.id, jti: payload.jti };
  }
}
