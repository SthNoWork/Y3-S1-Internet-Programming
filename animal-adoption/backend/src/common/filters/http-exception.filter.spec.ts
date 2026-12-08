import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter } from './http-exception.filter.js';

function run(exception: unknown) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  };
  new AllExceptionsFilter().catch(exception, host as any);
  return { status: status.mock.calls[0]![0], body: json.mock.calls[0]![0] };
}

function prismaError(code: string, meta?: Record<string, unknown>) {
  return new Prisma.PrismaClientKnownRequestError('x', {
    code,
    clientVersion: '6.19.3',
    meta,
  });
}

describe('AllExceptionsFilter', () => {
  it('keeps validation message arrays (400)', () => {
    const { status, body } = run(
      new BadRequestException(['name is required', 'email must be an email']),
    );
    expect(status).toBe(400);
    expect(body).toEqual({
      statusCode: 400,
      message: ['name is required', 'email must be an email'],
      error: 'Bad Request',
    });
  });

  it('wraps NotFoundException message in an array (404)', () => {
    const { status, body } = run(new NotFoundException('Animal 9 not found'));
    expect(status).toBe(404);
    expect(body.message).toEqual(['Animal 9 not found']);
    expect(body.error).toBe('Not Found');
  });

  it('maps Prisma P2002 to 409', () => {
    const { status, body } = run(prismaError('P2002', { target: ['email'] }));
    expect(status).toBe(409);
    expect(body.error).toBe('Conflict');
    expect(body.message[0]).toContain('email');
  });

  it('maps Prisma P2003 to 400', () => {
    const { status, body } = run(prismaError('P2003'));
    expect(status).toBe(400);
    expect(body.error).toBe('Bad Request');
  });

  it('maps Prisma P2025 to 404', () => {
    const { status, body } = run(prismaError('P2025'));
    expect(status).toBe(404);
    expect(body.error).toBe('Not Found');
  });

  it('maps unknown errors to 500 without leaking details', () => {
    const { status, body } = run(new Error('db password is hunter2'));
    expect(status).toBe(500);
    expect(body).toEqual({
      statusCode: 500,
      message: ['Internal server error'],
      error: 'Internal Server Error',
    });
  });
});
