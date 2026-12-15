import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { ACCOUNT_PUBLIC_SELECT } from '../accounts/accounts.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const account = await this.prisma.account.create({
      data: {
        ...dto,
        password: passwordHash,
        role: 'USER',
        banned: false,
      },
      select: ACCOUNT_PUBLIC_SELECT,
    });

    const accessToken = await this.jwtService.signAsync({
      sub: account.id,
      email: account.email,
      role: account.role,
    });

    return { accessToken, account };
  }

  async login(dto: LoginDto) {
    const account = await this.prisma.account.findUnique({
      where: { email: dto.email },
    });
    if (!account) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const validPassword = await bcrypt.compare(dto.password, account.password);
    if (!validPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (account.banned) {
      throw new ForbiddenException('This account has been banned');
    }

    const { password: _password, ...publicAccount } = account;
    const accessToken = await this.jwtService.signAsync({
      sub: account.id,
      email: account.email,
      role: account.role,
    });

    return { accessToken, account: publicAccount };
  }

  async getMe(userId: number) {
    const account = await this.prisma.account.findUnique({
      where: { id: userId },
      select: ACCOUNT_PUBLIC_SELECT,
    });
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    return account;
  }
}
