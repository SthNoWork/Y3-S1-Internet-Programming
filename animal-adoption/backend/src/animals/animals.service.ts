import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { ACCOUNT_PUBLIC_SELECT } from '../accounts/accounts.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAnimalDto } from './dto/create-animal.dto.js';
import { UpdateAnimalDto } from './dto/update-animal.dto.js';

const ANIMAL_INCLUDE = {
  species: true,
  categories: true,
  account: { select: ACCOUNT_PUBLIC_SELECT },
} as const;

export interface AnimalFilterQuery {
  q?: string;
  speciesId?: number;
  status?: string;
  categoryId?: number;
  accountId?: number;
}

@Injectable()
export class AnimalsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(filters: AnimalFilterQuery = {}) {
    const where: Prisma.AnimalWhereInput = {};

    const q = filters.q?.trim();
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { species: { name: { contains: q, mode: 'insensitive' } } },
        {
          categories: {
            some: { name: { contains: q, mode: 'insensitive' } },
          },
        },
      ];
    }
    if (filters.speciesId !== undefined) where.speciesId = filters.speciesId;
    const status = filters.status?.trim();
    if (status) where.status = status;
    if (filters.accountId !== undefined) where.accountId = filters.accountId;
    if (filters.categoryId !== undefined) {
      where.categories = { some: { id: filters.categoryId } };
    }

    return this.prisma.animal.findMany({
      where,
      include: ANIMAL_INCLUDE,
      orderBy: { id: 'asc' },
    });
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

  create(dto: CreateAnimalDto) {
    const { categoryIds, birthDate, imageUrls, ...rest } = dto;
    return this.prisma.animal.create({
      data: {
        ...rest,
        birthDate: new Date(birthDate),
        imageUrls: imageUrls ?? [],
        categories: categoryIds?.length
          ? { connect: categoryIds.map((id) => ({ id })) }
          : undefined,
      },
      include: ANIMAL_INCLUDE,
    });
  }

  async update(id: number, dto: UpdateAnimalDto) {
    await this.findOne(id);
    const { categoryIds, birthDate, ...rest } = dto;
    return this.prisma.animal.update({
      where: { id },
      data: {
        ...rest,
        birthDate: birthDate !== undefined ? new Date(birthDate) : undefined,
        categories:
          categoryIds !== undefined
            ? { set: categoryIds.map((catId) => ({ id: catId })) }
            : undefined,
      },
      include: ANIMAL_INCLUDE,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.animal.delete({ where: { id } });
  }
}
