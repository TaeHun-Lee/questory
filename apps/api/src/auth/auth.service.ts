import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { EventsService } from '../events/events.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { LoginDto, SignUpDto } from './dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly eventsService: EventsService,
  ) {}

  async signUp(dto: SignUpDto) {
    const email = dto.email.toLowerCase();
    const passwordHash = await bcrypt.hash(dto.password, 12);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email,
            passwordHash,
            profile: {
              create: {
                nickname: dto.nickname,
                avatarSeed: `avatar-${randomUUID()}`,
              },
            },
            growth: { create: {} },
          },
          include: {
            profile: { include: { activeClass: true } },
            growth: true,
          },
        });

        await this.eventsService.log(user.id, 'user_signed_up', {}, tx);
        return user;
      });

      return this.authResponse(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email is already registered.');
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: {
        profile: { include: { activeClass: true } },
        growth: true,
      },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    await this.eventsService.log(user.id, 'user_logged_in');
    return this.authResponse(user);
  }

  private authResponse(user: Parameters<UsersService['toUserSummary']>[0]) {
    return {
      access_token: this.signToken(user.id, user.email, 'access'),
      refresh_token: this.signToken(user.id, user.email, 'refresh'),
      user: this.usersService.toUserSummary(user),
    };
  }

  private signToken(userId: string, email: string, kind: 'access' | 'refresh') {
    const expiresIn =
      kind === 'access'
        ? this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m')
        : this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '30d');
    const secret =
      kind === 'access'
        ? this.configService.getOrThrow<string>('JWT_ACCESS_SECRET')
        : this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');

    return this.jwtService.sign(
      { sub: userId, email, token_use: kind },
      { secret, expiresIn: expiresIn as never },
    );
  }
}
