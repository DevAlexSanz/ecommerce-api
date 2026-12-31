import {
  Injectable,
  NotFoundException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';

import { PrismaService } from '../../db/prisma.service.js';
import { Prisma } from '../../db/generated/prisma/client.js';

import { SignInDto } from './dto/sign-in.dto.js';
import { SignUpDto } from './dto/sign-up.dto.js';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(private readonly prismaService: PrismaService) {}

  async signIn(dto: SignInDto) {
    const user = await this.prismaService.user.findUnique({
      where: dto.identifier.includes('@')
        ? { email: dto.identifier }
        : { username: dto.identifier },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    await this.comparePassword(user.password, dto.password);

    const { password, ...safeUser } = user;
    const refreshToken = await this.createSession(safeUser.id);

    return { user: safeUser, refreshToken };
  }

  async signUp({ username, email, password }: SignUpDto) {
    const existing = await this.prismaService.user.findFirst({
      where: { OR: [{ username: username }, { email: email }] },
    });

    if (existing) {
      throw new ConflictException('User already exists.');
    }

    try {
      const hashPassword = await this.hashPassword(password);

      return await this.prismaService.user.create({
        data: { username, email, password: hashPassword },
        omit: { password: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('User already exists');
      }

      throw error;
    }
  }

  async logout(refreshToken: string) {
    return this.revokeSession(refreshToken);
  }

  private async hashPassword(password: string): Promise<string> {
    return argon2.hash(password);
  }

  private async comparePassword(hash: string, password: string) {
    const isValid = await argon2.verify(hash, password);

    if (!isValid) {
      throw new UnauthorizedException('Invalid Credentials');
    }

    return;
  }

  private async createSession(userId: string) {
    const refreshToken = randomBytes(32).toString('base64url');

    await this.prismaService.userSession.create({
      data: {
        userId,
        refreshToken: createHash('sha256').update(refreshToken).digest('hex'),
        revokedAt: new Date(Date.now() + SESSION_TTL_MS),
      },
    });

    return refreshToken;
  }

  private revokeSession(refreshToken: string) {
    return this.prismaService.userSession.updateMany({
      where: { refreshToken, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
