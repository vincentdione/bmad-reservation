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
      throw new ConflictException({ code: 'EMAIL_EXISTS', message: 'Cet email est déjà utilisé' });
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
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
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'Email ou mot de passe incorrect' });
    }
    if (user.deletedAt) {
      throw new UnauthorizedException({ code: 'ACCOUNT_DELETED', message: 'Compte supprimé' });
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException({ code: 'ACCOUNT_LOCKED', message: 'Compte verrouillé' });
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      await this.handleFailedLogin(user.id);
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'Email ou mot de passe incorrect' });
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

      const isBlacklisted = await this.redis.sessionClient.get(`blacklist:${payload.jti}`);
      if (isBlacklisted) {
        throw new UnauthorizedException({ code: 'TOKEN_REVOKED', message: 'Token révoqué' });
      }

      await this.redis.sessionClient.setex(
        `blacklist:${payload.jti}`, 7 * 24 * 60 * 60, 'revoked',
      );

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub, deletedAt: null },
      });
      if (!user) throw new UnauthorizedException('Utilisateur introuvable');

      return this.generateTokens(user.id, user.email, user.role);
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new UnauthorizedException({ code: 'INVALID_REFRESH_TOKEN', message: 'Refresh token invalide' });
    }
  }

  async logout(userId: string, accessToken: string, refreshToken: string) {
    const decode = (token: string) => {
      try {
        return this.jwtService.decode(token) as any;
      } catch { return null; }
    };

    const accessPayload = decode(accessToken);
    const refreshPayload = decode(refreshToken);

    if (accessPayload?.jti && accessPayload?.exp) {
      const exp = accessPayload.exp - Math.floor(Date.now() / 1000);
      if (exp > 0) await this.redis.sessionClient.setex(`blacklist:${accessPayload.jti}`, exp, 'revoked');
    }
    if (refreshPayload?.jti && refreshPayload?.exp) {
      const exp = refreshPayload.exp - Math.floor(Date.now() / 1000);
      if (exp > 0) await this.redis.sessionClient.setex(`blacklist:${refreshPayload.jti}`, exp, 'revoked');
    }
  }

  private async generateTokens(userId: string, email: string, role: string) {
    const accessToken = this.jwtService.sign(
      { sub: userId, email, role, jti: uuidv4() },
      { secret: this.config.get<string>('JWT_ACCESS_SECRET'), expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRY') },
    );
    const refreshToken = this.jwtService.sign(
      { sub: userId, jti: uuidv4() },
      { secret: this.config.get<string>('JWT_REFRESH_SECRET'), expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRY') },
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
        data: { lockedUntil: new Date(Date.now() + 15 * 60 * 1000), failedLoginAttempts: 0 },
      });
    }
  }

  private sanitizeUser(user: any) {
    const { passwordHash, ...rest } = user;
    return rest;
  }
}
