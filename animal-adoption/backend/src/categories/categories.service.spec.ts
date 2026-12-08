import { NotFoundException } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';

function makePrisma() {
  return {
    category: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
}

describe('CategoriesService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: CategoriesService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new CategoriesService(prisma as any);
  });

  it('findAll orders by id', async () => {
    prisma.category.findMany.mockResolvedValue([]);
    await service.findAll();
    expect(prisma.category.findMany).toHaveBeenCalledWith({
      orderBy: { id: 'asc' },
    });
  });

  it('findOne throws NotFoundException when missing', async () => {
    prisma.category.findUnique.mockResolvedValue(null);
    await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
  });

  it('create passes the dto to prisma', async () => {
    prisma.category.create.mockResolvedValue({ id: 1, name: 'Calm' });
    await service.create({ name: 'Calm' });
    expect(prisma.category.create).toHaveBeenCalledWith({
      data: { name: 'Calm' },
    });
  });

  it('update and remove check existence first', async () => {
    prisma.category.findUnique.mockResolvedValue(null);
    await expect(service.update(1, { name: 'x' })).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.remove(1)).rejects.toThrow(NotFoundException);
    expect(prisma.category.update).not.toHaveBeenCalled();
    expect(prisma.category.delete).not.toHaveBeenCalled();
  });
});
