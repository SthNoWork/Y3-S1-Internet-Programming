import { ForbiddenException, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import type { AuthUser } from '../auth/auth.types.js';
import { AccountsService } from './accounts.service.js';

const ownerUser: AuthUser = { id: 1, email: 'a@a.com', role: 'USER' };
const otherUser: AuthUser = { id: 2, email: 'b@b.com', role: 'USER' };
const adminUser: AuthUser = { id: 9, email: 'admin@a.com', role: 'ADMIN' };

function makePrisma() {
  return {
    $transaction: vi.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    account: {
      findMany: vi.fn(),
      count: vi.fn(),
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

  it('returns a paginated response and never selects the password field', async () => {
    prisma.account.findMany.mockResolvedValue([{ id: 1, name: 'Happy Paws' }]);
    prisma.account.count.mockResolvedValue(1);

    const result = await service.findAll({ q: 'happy', page: 2, pageSize: 5 });

    expect(result).toEqual({
      items: [{ id: 1, name: 'Happy Paws' }],
      total: 1,
      page: 2,
      pageSize: 5,
    });
    const arg = prisma.account.findMany.mock.calls[0]![0];
    expect(arg.select.password).toBeUndefined();
    expect(arg.select.email).toBe(true);
    expect(arg.select.role).toBe(true);
    expect(arg.skip).toBe(5);
    expect(arg.take).toBe(5);
    expect(arg.where.OR).toHaveLength(2);
  });

  it('findOne throws NotFoundException when missing', async () => {
    prisma.account.findUnique.mockResolvedValue(null);
    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('create hashes password and omits password from returned select', async () => {
    prisma.account.create.mockResolvedValue({ id: 1 });
    await service.create({
      name: 'A',
      email: 'a@a.com',
      password: 'secret1',
    });
    const arg = prisma.account.create.mock.calls[0]![0];
    expect(arg.data.password).not.toBe('secret1');
    expect(await bcrypt.compare('secret1', arg.data.password)).toBe(true);
    expect(arg.select.password).toBeUndefined();
  });

  it('update checks existence first for owner', async () => {
    prisma.account.findUnique.mockResolvedValue(null);
    await expect(
      service.update(1, { name: 'X' }, ownerUser),
    ).rejects.toThrow(NotFoundException);
    expect(prisma.account.update).not.toHaveBeenCalled();
  });

  it('update and remove throw ForbiddenException for non-owner USER', async () => {
    await expect(
      service.update(1, { name: 'X' }, otherUser),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.update(2, { banned: true }, otherUser),
    ).rejects.toThrow(ForbiddenException);
    await expect(service.remove(1, otherUser)).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.account.update).not.toHaveBeenCalled();
    expect(prisma.account.delete).not.toHaveBeenCalled();
  });

  it('ADMIN can update another account', async () => {
    prisma.account.findUnique.mockResolvedValue({ id: 1 });
    prisma.account.update.mockResolvedValue({ id: 1, banned: true });
    await service.update(1, { banned: true }, adminUser);
    expect(prisma.account.update).toHaveBeenCalled();
  });

  it('remove deletes an existing account for owner', async () => {
    prisma.account.findUnique.mockResolvedValue({ id: 1 });
    await service.remove(1, ownerUser);
    expect(prisma.account.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});
