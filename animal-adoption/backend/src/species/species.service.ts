import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SpeciesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.species.findMany({ orderBy: { id: 'asc' } });
  }

  async findOne(id: number) {
    const species = await this.prisma.species.findUnique({ where: { id } });
    if (!species) {
      throw new NotFoundException(`Species with ID ${id} not found`);
    }
    return species;
  }
}
