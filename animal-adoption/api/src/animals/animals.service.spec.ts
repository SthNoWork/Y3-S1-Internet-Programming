import { NotFoundException } from '@nestjs/common';
import { AnimalsService } from './animals.service.js';

function makePrisma() {
  return {
    animal: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
}

describe('AnimalsService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: AnimalsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new AnimalsService(prisma as any);
  });

  it('findAll builds filters from the query', async () => {
    prisma.animal.findMany.mockResolvedValue([]);
    await service.findAll({
      q: ' bella ',
      speciesId: 1,
      status: 'available',
      categoryId: 4,
    });
    const { where } = prisma.animal.findMany.mock.calls[0]![0];
    expect(where.OR).toHaveLength(4);
    expect(where.speciesId).toBe(1);
    expect(where.status).toBe('available');
    expect(where.categories).toEqual({ some: { id: 4 } });
  });

  it('findAll without filters uses an empty where', async () => {
    prisma.animal.findMany.mockResolvedValue([]);
    await service.findAll();
    expect(prisma.animal.findMany.mock.calls[0]![0].where).toEqual({});
  });

  it('findOne throws NotFoundException when missing', async () => {
    prisma.animal.findUnique.mockResolvedValue(null);
    await expect(service.findOne(404)).rejects.toThrow(NotFoundException);
  });

  it('create converts birthDate and connects categories', async () => {
    prisma.animal.create.mockResolvedValue({ id: 1 });
    await service.create({
      name: 'Rex',
      birthDate: '2024-01-02',
      gender: 'male',
      description: 'd',
      requirement: 'r',
      accountId: 1,
      speciesId: 1,
      categoryIds: [1, 2],
    });
    const { data } = prisma.animal.create.mock.calls[0]![0];
    expect(data.birthDate).toBeInstanceOf(Date);
    expect(data.imageUrls).toEqual([]);
    expect(data.categories).toEqual({ connect: [{ id: 1 }, { id: 2 }] });
    expect(data.categoryIds).toBeUndefined();
  });

  it('update replaces categories using set', async () => {
    prisma.animal.findUnique.mockResolvedValue({ id: 1 });
    prisma.animal.update.mockResolvedValue({ id: 1 });
    await service.update(1, { categoryIds: [3] });
    const { data } = prisma.animal.update.mock.calls[0]![0];
    expect(data.categories).toEqual({ set: [{ id: 3 }] });
    expect(data.birthDate).toBeUndefined();
  });

  it('remove checks existence then deletes', async () => {
    prisma.animal.findUnique.mockResolvedValue({ id: 1 });
    await service.remove(1);
    expect(prisma.animal.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });

  it('remove throws NotFoundException for unknown id', async () => {
    prisma.animal.findUnique.mockResolvedValue(null);
    await expect(service.remove(9)).rejects.toThrow(NotFoundException);
    expect(prisma.animal.delete).not.toHaveBeenCalled();
  });
});
