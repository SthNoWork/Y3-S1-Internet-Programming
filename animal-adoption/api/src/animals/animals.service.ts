import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { ACCOUNT_PUBLIC_SELECT } from '../accounts/accounts.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import type { Page } from '../common/page.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAnimalDto } from './dto/create-animal.dto.js';
import type { ListAnimalsQuery } from './dto/list-animals.query.js';
import { UpdateAnimalDto } from './dto/update-animal.dto.js';

const ANIMAL_INCLUDE = {
  species: true,
  categories: true,
  account: { select: ACCOUNT_PUBLIC_SELECT },
} as const;

export type AnimalFilterQuery = ListAnimalsQuery;

function parseIdList(raw?: string, single?: number): number[] {
  const ids = new Set<number>();
  if (single !== undefined) ids.add(single);
  if (raw) {
    for (const part of raw.split(',')) {
      const n = Number(part.trim());
      if (Number.isInteger(n) && n > 0) ids.add(n);
    }
  }
  return [...ids];
}

@Injectable()
export class AnimalsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListAnimalsQuery = {}): Promise<Page<any>> {
    const andFilters: Prisma.AnimalWhereInput[] = [];

    const q = query.q?.trim();
    if (q) {
      andFilters.push({
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { species: { name: { contains: q, mode: 'insensitive' } } },
          {
            categories: {
              some: { name: { contains: q, mode: 'insensitive' } },
            },
          },
          { account: { name: { contains: q, mode: 'insensitive' } } },
        ],
      });
    }

    const location = query.location?.trim();
    if (location) {
      andFilters.push({
        account: {
          OR: [
            { name: { contains: location, mode: 'insensitive' } },
            { description: { contains: location, mode: 'insensitive' } },
            { notes: { contains: location, mode: 'insensitive' } },
          ],
        },
      });
    }

    const speciesIdList = parseIdList(query.speciesIds, query.speciesId);
    if (speciesIdList.length === 1) {
      andFilters.push({ speciesId: speciesIdList[0] });
    } else if (speciesIdList.length > 1) {
      andFilters.push({ speciesId: { in: speciesIdList } });
    }

    const categoryIdList = parseIdList(query.categoryIds, query.categoryId);
    if (categoryIdList.length === 1) {
      andFilters.push({ categories: { some: { id: categoryIdList[0] } } });
    } else if (categoryIdList.length > 1) {
      if (query.matchAllCategories === 'false') {
        andFilters.push({
          categories: { some: { id: { in: categoryIdList } } },
        });
      } else {
        for (const catId of categoryIdList) {
          andFilters.push({ categories: { some: { id: catId } } });
        }
      }
    }

    const status = query.status?.trim();
    if (status) andFilters.push({ status });

    if (query.accountId !== undefined) {
      andFilters.push({ accountId: query.accountId });
    }

    const where: Prisma.AnimalWhereInput =
      andFilters.length === 0
        ? {}
        : andFilters.length === 1
          ? andFilters[0]!
          : { AND: andFilters };

    const sort = query.sort ?? 'id';
    const order = query.order ?? 'desc';
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 10;

    const orderBy: Prisma.AnimalOrderByWithRelationInput[] =
      sort === 'id' ? [{ id: order }] : [{ [sort]: order }, { id: 'asc' }];

    const [items, total] = await this.prisma.$transaction([
      this.prisma.animal.findMany({
        where,
        include: ANIMAL_INCLUDE,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.animal.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(id: number) {
    const animal = await this.prisma.animal.findUnique({
      where: { id },
      include: ANIMAL_INCLUDE,
    });
    if (!animal) {
      throw new NotFoundException(`Animal with ID ${id} not found`);
    }
    return animal;
  }

  create(dto: CreateAnimalDto, user: AuthUser) {
    const { categoryIds, birthDate, imageUrls, accountId: _ignored, ...rest } =
      dto;
    const accountId =
      user.role === 'ADMIN' && dto.accountId ? dto.accountId : user.id;

    return this.prisma.animal.create({
      data: {
        ...rest,
        accountId,
        birthDate: new Date(birthDate),
        imageUrls: imageUrls ?? [],
        categories: categoryIds?.length
          ? { connect: categoryIds.map((id) => ({ id })) }
          : undefined,
      },
      include: ANIMAL_INCLUDE,
    });
  }

  async update(id: number, dto: UpdateAnimalDto, user: AuthUser) {
    const animal = await this.findOne(id);
    if (animal.accountId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException('You can only edit your own animal listings');
    }

    const { categoryIds, birthDate, accountId: requestedAccountId, ...rest } =
      dto;
    const accountId =
      user.role === 'ADMIN' && requestedAccountId !== undefined
        ? requestedAccountId
        : undefined;

    return this.prisma.animal.update({
      where: { id },
      data: {
        ...rest,
        accountId,
        birthDate: birthDate !== undefined ? new Date(birthDate) : undefined,
        categories:
          categoryIds !== undefined
            ? { set: categoryIds.map((catId) => ({ id: catId })) }
            : undefined,
      },
      include: ANIMAL_INCLUDE,
    });
  }

  async remove(id: number, user: AuthUser) {
    const animal = await this.findOne(id);
    if (animal.accountId !== user.id && user.role !== 'ADMIN') {
      throw new ForbiddenException(
        'You can only delete your own animal listings',
      );
    }
    await this.prisma.animal.delete({ where: { id } });
  }
}
