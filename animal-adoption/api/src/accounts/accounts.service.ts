import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { AuthUser } from '../auth/auth.types.js';
import type { Page } from '../common/page.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAccountDto } from './dto/create-account.dto.js';
import type { ListAccountsQuery } from './dto/list-accounts.query.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';

// Explicit allow-list: `password` is intentionally never selected.
export const ACCOUNT_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  description: true,
  profileImageUrl: true,
  coverImageUrl: true,
  phone: true,
  notes: true,
  latitude: true,
  longitude: true,
  banned: true,
  createdAt: true,
} as const;

const ACCOUNT_WITH_ANIMALS_SELECT = {
  ...ACCOUNT_PUBLIC_SELECT,
  animals: { include: { species: true, categories: true } },
} as const;

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListAccountsQuery = {}): Promise<Page<any>> {
    const q = query.q?.trim();
    const where: Prisma.AccountWhereInput = q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.account.findMany({
        where,
        select: ACCOUNT_WITH_ANIMALS_SELECT,
        orderBy: { id: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.account.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(id: number) {
    const account = await this.prisma.account.findUnique({
      where: { id },
      select: ACCOUNT_WITH_ANIMALS_SELECT,
    });
    if (!account) {
      throw new NotFoundException(`Account with ID ${id} not found`);
    }
    return account;
  }

  async create(dto: CreateAccountDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    return this.prisma.account.create({
      data: {
        ...dto,
        password: passwordHash,
      },
      select: ACCOUNT_PUBLIC_SELECT,
    });
  }

  async update(id: number, dto: UpdateAccountDto, user: AuthUser) {
    if (id !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only update your own account');
    }
    if (dto.banned !== undefined && user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can change ban status');
    }

    await this.findOne(id);
    const data = { ...dto };
    if (data.password !== undefined) {
      data.password = await bcrypt.hash(data.password, 10);
    }

    return this.prisma.account.update({
      where: { id },
      data,
      select: ACCOUNT_PUBLIC_SELECT,
    });
  }

  async remove(id: number, user: AuthUser) {
    if (id !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only delete your own account');
    }
    await this.findOne(id);
    await this.prisma.account.delete({ where: { id } });
  }
}
