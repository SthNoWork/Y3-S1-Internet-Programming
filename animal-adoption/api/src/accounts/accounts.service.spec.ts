import { NotFoundException } from '@nestjs/common';
import { AccountsService } from './accounts.service.js';

function makePrisma() {
  return {
    account: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
}

describe('AccountsService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: AccountsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new AccountsService(prisma as any);
  });

  it('never selects the password field', async () => {
    prisma.account.findMany.mockResolvedValue([]);
    await service.findAll();
    const arg = prisma.account.findMany.mock.calls[0]![0];
    expect(arg.select.password).toBeUndefined();
    expect(arg.select.email).toBe(true);
  });

  it('findOne throws NotFoundException when missing', async () => {
    prisma.account.findUnique.mockResolvedValue(null);
    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('create omits password from the returned select', async () => {
    prisma.account.create.mockResolvedValue({ id: 1 });
    await service.create({
      name: 'A',
      email: 'a@a.com',
      password: 'secret1',
    });
    const arg = prisma.account.create.mock.calls[0]![0];
    expect(arg.select.password).toBeUndefined();
  });

  it('update checks existence first', async () => {
    prisma.account.findUnique.mockResolvedValue(null);
    await expect(service.update(5, { name: 'X' })).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.account.update).not.toHaveBeenCalled();
  });

  it('remove deletes an existing account', async () => {
    prisma.account.findUnique.mockResolvedValue({ id: 1 });
    await service.remove(1);
    expect(prisma.account.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
