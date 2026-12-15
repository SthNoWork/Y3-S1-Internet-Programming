import {
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { AuthService } from './auth.service.js';

function makePrisma() {
  return {
    account: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },
  };
}

function makeJwt() {
  return {
    signAsync: vi.fn().mockResolvedValue('signed.jwt.token'),
  };
}

describe('AuthService', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let jwt: ReturnType<typeof makeJwt>;
  let service: AuthService;

  beforeEach(() => {
    prisma = makePrisma();
    jwt = makeJwt();
    service = new AuthService(prisma as any, jwt as any);
  });

  it('register hashes password, forces USER role, and returns accessToken', async () => {
    prisma.account.create.mockResolvedValue({
      id: 1,
      name: 'Shelter',
      email: 's@test.com',
      role: 'USER',
    });

    const result = await service.register({
      name: 'Shelter',
      email: 's@test.com',
      password: 'password123',
    });

    const createArg = prisma.account.create.mock.calls[0]![0];
    expect(createArg.data.role).toBe('USER');
    expect(createArg.data.password).not.toBe('password123');
    expect(await bcrypt.compare('password123', createArg.data.password)).toBe(
      true,
    );
    expect(createArg.select.password).toBeUndefined();
    expect(result.accessToken).toBe('signed.jwt.token');
  });

  it('login succeeds with valid credentials and omits password', async () => {
    const hash = await bcrypt.hash('password123', 10);
    prisma.account.findUnique.mockResolvedValue({
      id: 2,
      name: 'Shelter',
      email: 's@test.com',
      password: hash,
      role: 'USER',
      banned: false,
    });

    const result = await service.login({
      email: 's@test.com',
      password: 'password123',
    });

    expect(result.accessToken).toBe('signed.jwt.token');
    expect((result.account as Record<string, unknown>).password).toBeUndefined();
  });

  it('login throws UnauthorizedException for wrong password or unknown email', async () => {
    prisma.account.findUnique.mockResolvedValue(null);
    await expect(
      service.login({ email: 'missing@test.com', password: 'password123' }),
    ).rejects.toThrow(UnauthorizedException);

    const hash = await bcrypt.hash('password123', 10);
    prisma.account.findUnique.mockResolvedValue({
      id: 2,
      email: 's@test.com',
      password: hash,
      role: 'USER',
      banned: false,
    });
    await expect(
      service.login({ email: 's@test.com', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('login throws ForbiddenException when account is banned', async () => {
    const hash = await bcrypt.hash('password123', 10);
    prisma.account.findUnique.mockResolvedValue({
      id: 3,
      email: 'banned@test.com',
      password: hash,
      role: 'USER',
      banned: true,
    });

    await expect(
      service.login({ email: 'banned@test.com', password: 'password123' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('getMe throws NotFoundException when missing', async () => {
    prisma.account.findUnique.mockResolvedValue(null);
    await expect(service.getMe(999)).rejects.toThrow(NotFoundException);
  });
});
