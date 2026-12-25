process.env.DATABASE_URL ??=
  'postgresql://test:test@localhost:5432/pawfinder_test?schema=public';
process.env.JWT_SECRET ??= 'test_jwt_secret_for_e2e_12345';
process.env.NODE_ENV = 'test';

import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { configureApp } from '../src/setup.js';

interface AccountRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: 'USER' | 'ADMIN';
  description: string | null;
  profileImageUrl: string | null;
  coverImageUrl: string | null;
  phone: string | null;
  notes: string | null;
  latitude: number | null;
  longitude: number | null;
  banned: boolean;
  createdAt: Date;
}

interface LookupRow {
  id: number;
  name: string;
}

interface AnimalRow {
  id: number;
  accountId: number;
  speciesId: number;
  name: string;
  birthDate: Date;
  gender: string;
  status: string;
  description: string;
  requirement: string;
  thumbnailUrl: string | null;
  imageUrls: string[];
  isVaccinated: boolean;
  isNeutered: boolean;
  categoryIds: number[];
}

function projectAccount(row: AccountRow, select?: Record<string, any>) {
  if (!select) return { ...row };
  const out: Record<string, any> = {};
  for (const [key, val] of Object.entries(select)) {
    if (val && key !== 'animals') {
      out[key] = (row as Record<string, any>)[key];
    }
  }
  return out;
}

function matchesContains(
  value: string | null | undefined,
  clause: { contains: string },
): boolean {
  return (value ?? '').toLowerCase().includes(clause.contains.toLowerCase());
}

function createInMemoryPrisma(seedPasswordHash: string) {
  let nextAccountId = 4;
  let nextAnimalId = 5;
  let nextCategoryId = 4;

  const species: LookupRow[] = [
    { id: 1, name: 'Dog' },
    { id: 2, name: 'Cat' },
  ];
  const categories: LookupRow[] = [
    { id: 1, name: 'Active' },
    { id: 2, name: 'Calm' },
    { id: 3, name: 'Good with Kids' },
  ];
  const accounts: AccountRow[] = [
    {
      id: 1,
      name: 'Happy Paws Rescue',
      email: 'contact@happypaws.org',
      password: seedPasswordHash,
      role: 'USER',
      description: 'Phnom Penh dog rescue',
      profileImageUrl: null,
      coverImageUrl: null,
      phone: null,
      notes: 'Open weekdays',
      latitude: 11.5761,
      longitude: 104.923,
      banned: false,
      createdAt: new Date('2026-01-01'),
    },
    {
      id: 2,
      name: 'Bay Area Pet Haven',
      email: 'info@bayareapethaven.org',
      password: seedPasswordHash,
      role: 'USER',
      description: 'Cat sanctuary',
      profileImageUrl: null,
      coverImageUrl: null,
      phone: null,
      notes: 'By appointment',
      latitude: 11.5508,
      longitude: 104.9282,
      banned: false,
      createdAt: new Date('2026-01-02'),
    },
    {
      id: 3,
      name: 'Paw Finder Admin',
      email: 'admin@pawfinder.org',
      password: seedPasswordHash,
      role: 'ADMIN',
      description: 'System admin',
      profileImageUrl: null,
      coverImageUrl: null,
      phone: null,
      notes: null,
      latitude: null,
      longitude: null,
      banned: false,
      createdAt: new Date('2026-01-03'),
    },
  ];
  const animals: AnimalRow[] = [
    {
      id: 1,
      accountId: 1,
      speciesId: 1,
      name: 'Bella',
      birthDate: new Date('2023-05-01'),
      gender: 'female',
      status: 'available',
      description: 'Sweet golden retriever',
      requirement: 'Fenced yard',
      thumbnailUrl: null,
      imageUrls: [],
      isVaccinated: true,
      isNeutered: true,
      categoryIds: [1, 3],
    },
    {
      id: 2,
      accountId: 2,
      speciesId: 2,
      name: 'Milo',
      birthDate: new Date('2024-02-01'),
      gender: 'male',
      status: 'available',
      description: 'Quiet tabby cat',
      requirement: 'Indoor only',
      thumbnailUrl: null,
      imageUrls: [],
      isVaccinated: true,
      isNeutered: false,
      categoryIds: [2],
    },
    {
      id: 3,
      accountId: 1,
      speciesId: 1,
      name: 'Charlie',
      birthDate: new Date('2022-08-15'),
      gender: 'male',
      status: 'adopted',
      description: 'Playful beagle',
      requirement: 'Active home',
      thumbnailUrl: null,
      imageUrls: [],
      isVaccinated: true,
      isNeutered: true,
      categoryIds: [1],
    },
    {
      id: 4,
      accountId: 2,
      speciesId: 2,
      name: 'Luna',
      birthDate: new Date('2024-06-10'),
      gender: 'female',
      status: 'available',
      description: 'Friendly kitten',
      requirement: 'Loving home',
      thumbnailUrl: null,
      imageUrls: [],
      isVaccinated: false,
      isNeutered: false,
      categoryIds: [2, 3],
    },
  ];

  function hydrateAnimal(row: AnimalRow, include?: Record<string, any>) {
    const base: Record<string, any> = {
      id: row.id,
      accountId: row.accountId,
      speciesId: row.speciesId,
      name: row.name,
      birthDate: row.birthDate,
      gender: row.gender,
      status: row.status,
      description: row.description,
      requirement: row.requirement,
      thumbnailUrl: row.thumbnailUrl,
      imageUrls: row.imageUrls,
      isVaccinated: row.isVaccinated,
      isNeutered: row.isNeutered,
    };
    if (include?.species) {
      base.species = species.find((s) => s.id === row.speciesId) ?? null;
    }
    if (include?.categories) {
      base.categories = categories.filter((c) => row.categoryIds.includes(c.id));
    }
    if (include?.account) {
      const acc = accounts.find((a) => a.id === row.accountId);
      base.account = acc
        ? projectAccount(acc, include.account.select)
        : null;
    }
    return base;
  }

  function matchAnimalWhere(row: AnimalRow, where: Record<string, any>): boolean {
    if (!where || Object.keys(where).length === 0) return true;
    if (Array.isArray(where.AND)) {
      return where.AND.every((cond) => matchAnimalWhere(row, cond));
    }
    if (Array.isArray(where.OR)) {
      return where.OR.some((cond) => matchAnimalWhere(row, cond));
    }
    if (where.name && !matchesContains(row.name, where.name)) return false;
    if (where.description && !matchesContains(row.description, where.description))
      return false;
    if (where.status && row.status !== where.status) return false;
    if (where.accountId !== undefined && row.accountId !== where.accountId)
      return false;
    if (where.speciesId !== undefined) {
      if (typeof where.speciesId === 'number' && row.speciesId !== where.speciesId)
        return false;
      if (
        typeof where.speciesId === 'object' &&
        Array.isArray(where.speciesId.in) &&
        !where.speciesId.in.includes(row.speciesId)
      )
        return false;
    }
    if (where.species?.name) {
      const sp = species.find((s) => s.id === row.speciesId);
      if (!matchesContains(sp?.name, where.species.name)) return false;
    }
    if (where.account) {
      const acc = accounts.find((a) => a.id === row.accountId);
      if (!acc) return false;
      if (where.account.name && !matchesContains(acc.name, where.account.name))
        return false;
      if (Array.isArray(where.account.OR)) {
        const hit = where.account.OR.some((c: Record<string, any>) => {
          if (c.name) return matchesContains(acc.name, c.name);
          if (c.description) return matchesContains(acc.description, c.description);
          if (c.notes) return matchesContains(acc.notes, c.notes);
          return false;
        });
        if (!hit) return false;
      }
    }
    if (where.categories?.some) {
      const some = where.categories.some;
      const rowCats = categories.filter((c) => row.categoryIds.includes(c.id));
      if (some.id !== undefined) {
        if (typeof some.id === 'number' && !row.categoryIds.includes(some.id))
          return false;
        if (
          typeof some.id === 'object' &&
          Array.isArray(some.id.in) &&
          !row.categoryIds.some((id) => some.id.in.includes(id))
        )
          return false;
      }
      if (some.name && !rowCats.some((c) => matchesContains(c.name, some.name)))
        return false;
    }
    return true;
  }

  function sortRows<T extends Record<string, any>>(
    rows: T[],
    orderBy: Record<string, 'asc' | 'desc'> | Record<string, 'asc' | 'desc'>[],
  ): T[] {
    const specs = Array.isArray(orderBy) ? orderBy : [orderBy];
    return [...rows].sort((a, b) => {
      for (const spec of specs) {
        const [key, dir] = Object.entries(spec)[0]!;
        const av = a[key];
        const bv = b[key];
        const cmp =
          av instanceof Date && bv instanceof Date
            ? av.getTime() - bv.getTime()
            : av < bv
              ? -1
              : av > bv
                ? 1
                : 0;
        if (cmp !== 0) return dir === 'desc' ? -cmp : cmp;
      }
      return 0;
    });
  }

  return {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    $transaction: vi.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    account: {
      findMany: vi.fn(async (args: any = {}) => {
        const qOr = args.where?.OR;
        let filtered = accounts.filter((acc) => {
          if (!Array.isArray(qOr)) return true;
          return qOr.some((c: any) =>
            c.name
              ? matchesContains(acc.name, c.name)
              : matchesContains(acc.description, c.description),
          );
        });
        if (args.orderBy) filtered = sortRows(filtered, args.orderBy);
        const start = args.skip ?? 0;
        const end = args.take !== undefined ? start + args.take : undefined;
        return filtered.slice(start, end).map((acc) => {
          const out = projectAccount(acc, args.select);
          if (args.select?.animals) {
            out.animals = animals
              .filter((an) => an.accountId === acc.id)
              .map((an) => hydrateAnimal(an, args.select.animals.include));
          }
          return out;
        });
      }),
      count: vi.fn(async (args: any = {}) => {
        const qOr = args.where?.OR;
        return accounts.filter((acc) => {
          if (!Array.isArray(qOr)) return true;
          return qOr.some((c: any) =>
            c.name
              ? matchesContains(acc.name, c.name)
              : matchesContains(acc.description, c.description),
          );
        }).length;
      }),
      findUnique: vi.fn(async (args: any) => {
        const acc = accounts.find((a) =>
          args.where.id !== undefined
            ? a.id === args.where.id
            : a.email === args.where.email,
        );
        if (!acc) return null;
        if (!args.select) return { ...acc };
        const out = projectAccount(acc, args.select);
        if (args.select?.animals) {
          out.animals = animals
            .filter((an) => an.accountId === acc.id)
            .map((an) => hydrateAnimal(an, args.select.animals.include));
        }
        return out;
      }),
      create: vi.fn(async (args: any) => {
        if (accounts.some((a) => a.email === args.data.email)) {
          throw new Prisma.PrismaClientKnownRequestError(
            'Unique constraint failed',
            {
              code: 'P2002',
              clientVersion: '6.19.3',
              meta: { target: ['email'] },
            },
          );
        }
        const row: AccountRow = {
          id: nextAccountId++,
          name: args.data.name,
          email: args.data.email,
          password: args.data.password,
          role: args.data.role ?? 'USER',
          description: args.data.description ?? null,
          profileImageUrl: args.data.profileImageUrl ?? null,
          coverImageUrl: args.data.coverImageUrl ?? null,
          phone: args.data.phone ?? null,
          notes: args.data.notes ?? null,
          latitude: args.data.latitude ?? null,
          longitude: args.data.longitude ?? null,
          banned: args.data.banned ?? false,
          createdAt: new Date(),
        };
        accounts.push(row);
        return projectAccount(row, args.select);
      }),
      update: vi.fn(async (args: any) => {
        const acc = accounts.find((a) => a.id === args.where.id);
        if (!acc) throw new Error('Not found');
        Object.assign(acc, args.data);
        return projectAccount(acc, args.select);
      }),
      delete: vi.fn(async (args: any) => {
        const idx = accounts.findIndex((a) => a.id === args.where.id);
        if (idx !== -1) accounts.splice(idx, 1);
      }),
    },
    animal: {
      findMany: vi.fn(async (args: any = {}) => {
        let filtered = animals.filter((an) =>
          matchAnimalWhere(an, args.where ?? {}),
        );
        if (args.orderBy) filtered = sortRows(filtered, args.orderBy);
        const start = args.skip ?? 0;
        const end = args.take !== undefined ? start + args.take : undefined;
        return filtered
          .slice(start, end)
          .map((an) => hydrateAnimal(an, args.include));
      }),
      count: vi.fn(async (args: any = {}) => {
        return animals.filter((an) => matchAnimalWhere(an, args.where ?? {}))
          .length;
      }),
      findUnique: vi.fn(async (args: any) => {
        const row = animals.find((a) => a.id === args.where.id);
        return row ? hydrateAnimal(row, args.include) : null;
      }),
      create: vi.fn(async (args: any) => {
        const catIds = (args.data.categories?.connect ?? []).map(
          (c: { id: number }) => c.id,
        );
        const row: AnimalRow = {
          id: nextAnimalId++,
          accountId: args.data.accountId,
          speciesId: args.data.speciesId,
          name: args.data.name,
          birthDate: args.data.birthDate,
          gender: args.data.gender,
          status: args.data.status ?? 'available',
          description: args.data.description,
          requirement: args.data.requirement,
          thumbnailUrl: args.data.thumbnailUrl ?? null,
          imageUrls: args.data.imageUrls ?? [],
          isVaccinated: args.data.isVaccinated ?? false,
          isNeutered: args.data.isNeutered ?? false,
          categoryIds: catIds,
        };
        animals.push(row);
        return hydrateAnimal(row, args.include);
      }),
      update: vi.fn(async (args: any) => {
        const row = animals.find((a) => a.id === args.where.id);
        if (!row) throw new Error('Not found');
        const { categories: catUpdate, accountId, ...rest } = args.data;
        for (const [k, v] of Object.entries(rest)) {
          if (v !== undefined) (row as Record<string, any>)[k] = v;
        }
        if (accountId !== undefined) row.accountId = accountId;
        if (catUpdate?.set) {
          row.categoryIds = catUpdate.set.map((c: { id: number }) => c.id);
        }
        return hydrateAnimal(row, args.include);
      }),
      delete: vi.fn(async (args: any) => {
        const idx = animals.findIndex((a) => a.id === args.where.id);
        if (idx !== -1) animals.splice(idx, 1);
      }),
    },
    category: {
      findMany: vi.fn(async () => [...categories]),
      findUnique: vi.fn(async (args: any) => {
        return categories.find((c) => c.id === args.where.id) ?? null;
      }),
      create: vi.fn(async (args: any) => {
        if (categories.some((c) => c.name === args.data.name)) {
          throw new Prisma.PrismaClientKnownRequestError(
            'Unique constraint failed',
            {
              code: 'P2002',
              clientVersion: '6.19.3',
              meta: { target: ['name'] },
            },
          );
        }
        const row = { id: nextCategoryId++, name: args.data.name };
        categories.push(row);
        return row;
      }),
      update: vi.fn(async (args: any) => {
        const row = categories.find((c) => c.id === args.where.id);
        if (!row) throw new Error('Not found');
        row.name = args.data.name;
        return row;
      }),
      delete: vi.fn(async (args: any) => {
        const idx = categories.findIndex((c) => c.id === args.where.id);
        if (idx !== -1) categories.splice(idx, 1);
      }),
    },
    species: {
      findMany: vi.fn(async () => [...species]),
      findUnique: vi.fn(async (args: any) => {
        return species.find((s) => s.id === args.where.id) ?? null;
      }),
    },
  };
}

describe('Paw Finder API (e2e)', () => {
  let app: INestApplication<App>;
  let userToken: string;
  let otherUserToken: string;
  let adminToken: string;

  beforeAll(async () => {
    const seedPasswordHash = await bcrypt.hash('password123', 4);
    const fakePrisma = createInMemoryPrisma(seedPasswordHash);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(fakePrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    const loginAs = async (email: string) => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password: 'password123' })
        .expect(200);
      return res.body.accessToken as string;
    };

    userToken = await loginAs('contact@happypaws.org');
    otherUserToken = await loginAs('info@bayareapethaven.org');
    adminToken = await loginAs('admin@pawfinder.org');
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves Swagger documentation at /docs and /docs-json', async () => {
    const jsonRes = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    expect(jsonRes.body.info.title).toBe('Paw Finder API');
    expect(jsonRes.body.paths['/animals']).toBeDefined();

    await request(app.getHttpServer()).get('/docs').expect((res) => {
      expect([200, 301]).toContain(res.status);
    });
  });

  it('POST /auth/register creates USER without password, rejects duplicate email (409), and blocks role escalation (400)', async () => {
    const created = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'New Shelter',
        email: 'new@shelter.org',
        password: 'secretpassword',
      })
      .expect(201);
    expect(created.body.account.role).toBe('USER');
    expect(created.body.account.password).toBeUndefined();
    expect(created.body.accessToken).toBeTruthy();

    const dup = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Dup Shelter',
        email: 'new@shelter.org',
        password: 'secretpassword',
      })
      .expect(409);
    expect(dup.body).toMatchObject({
      statusCode: 409,
      error: 'Conflict',
    });
    expect(Array.isArray(dup.body.message)).toBe(true);

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Evil',
        email: 'evil@shelter.org',
        password: 'secretpassword',
        role: 'ADMIN',
      })
      .expect(400);
  });

  it('GET /auth/me returns the logged-in account and rejects missing token with 401', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);

    const me = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(me.body.email).toBe('contact@happypaws.org');
    expect(me.body.password).toBeUndefined();
  });

  it('GET /animals returns paginated { items, total, page, pageSize } newest first', async () => {
    const page1 = await request(app.getHttpServer())
      .get('/animals')
      .expect(200);
    expect(page1.body.total).toBe(4);
    expect(page1.body.page).toBe(1);
    expect(page1.body.pageSize).toBe(10);
    expect(page1.body.items[0].name).toBe('Luna');

    const page2 = await request(app.getHttpServer())
      .get('/animals?page=2&pageSize=2&sort=id&order=asc')
      .expect(200);
    expect(page2.body.total).toBe(4);
    expect(page2.body.page).toBe(2);
    expect(page2.body.pageSize).toBe(2);
    expect(page2.body.items.map((a: any) => a.name)).toEqual([
      'Charlie',
      'Luna',
    ]);
  });

  it('GET /animals filters by q, speciesIds, categoryIds, and location', async () => {
    const byName = await request(app.getHttpServer())
      .get('/animals?q=bella')
      .expect(200);
    expect(byName.body.items.map((a: any) => a.name)).toEqual(['Bella']);

    const bySpecies = await request(app.getHttpServer())
      .get('/animals?speciesIds=2')
      .expect(200);
    expect(bySpecies.body.total).toBe(2);

    const byAllCats = await request(app.getHttpServer())
      .get('/animals?categoryIds=1,3&matchAllCategories=true')
      .expect(200);
    expect(byAllCats.body.items.map((a: any) => a.name)).toEqual(['Bella']);

    const byAnyCats = await request(app.getHttpServer())
      .get('/animals?categoryIds=1,2&matchAllCategories=false')
      .expect(200);
    expect(byAnyCats.body.total).toBe(4);

    const byLocation = await request(app.getHttpServer())
      .get('/animals?location=bay%20area')
      .expect(200);
    expect(byLocation.body.items.map((a: any) => a.name)).toEqual([
      'Luna',
      'Milo',
    ]);
  });

  it('GET /animals rejects invalid pageSize and disallowed sort fields with 400', async () => {
    await request(app.getHttpServer())
      .get('/animals?pageSize=500')
      .expect(400);
    await request(app.getHttpServer())
      .get('/animals?sort=password')
      .expect(400);
  });

  it('POST / PATCH / DELETE /animals enforces authentication, ownership, and admin override', async () => {
    await request(app.getHttpServer())
      .post('/animals')
      .send({ name: 'NoAuth' })
      .expect(401);

    const created = await request(app.getHttpServer())
      .post('/animals')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: 'Koko',
        birthDate: '2024-04-01',
        gender: 'female',
        description: 'Cute pup',
        requirement: 'Yard',
        speciesId: 1,
        accountId: 2, // spoofed: server must override with JWT user id (1)
        categoryIds: [1],
      })
      .expect(201);
    expect(created.body.accountId).toBe(1);
    const id = created.body.id as number;

    await request(app.getHttpServer())
      .patch(`/animals/${id}`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ name: 'Hijack' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/animals/${id}`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .expect(403);

    const updated = await request(app.getHttpServer())
      .patch(`/animals/${id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Koko Edited' })
      .expect(200);
    expect(updated.body.name).toBe('Koko Edited');

    await request(app.getHttpServer())
      .delete(`/animals/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);

    await request(app.getHttpServer()).get(`/animals/${id}`).expect(404);
  });

  it('GET /accounts is paginated without password hashes, and ban is admin-only', async () => {
    const res = await request(app.getHttpServer())
      .get('/accounts?page=1&pageSize=2')
      .expect(200);
    expect(res.body.total).toBe(4);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items[0].password).toBeUndefined();

    await request(app.getHttpServer())
      .patch('/accounts/1')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ banned: true })
      .expect(403);

    const banned = await request(app.getHttpServer())
      .patch('/accounts/2')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ banned: true })
      .expect(200);
    expect(banned.body.banned).toBe(true);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'info@bayareapethaven.org', password: 'password123' })
      .expect(403);
  });

  it('POST and DELETE /categories are admin-only', async () => {
    await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Senior' })
      .expect(403);

    const created = await request(app.getHttpServer())
      .post('/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Senior' })
      .expect(201);

    await request(app.getHttpServer())
      .delete(`/categories/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);
  });
});
