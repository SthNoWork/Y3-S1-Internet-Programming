import 'reflect-metadata';
import { validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  const validEnv = {
    PORT: '3000',
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/pawfinder',
    JWT_SECRET: 'change_me_in_m3',
    JWT_EXPIRES_IN: '1d',
    FRONTEND_URL: 'http://localhost:5173',
  };

  it('passes valid configuration and transforms PORT to a number', () => {
    const result = validateEnv(validEnv);
    expect(result.PORT).toBe(3000);
    expect(result.NODE_ENV).toBe('test');
    expect(result.DATABASE_URL).toBe(validEnv.DATABASE_URL);
    expect(result.JWT_SECRET).toBe(validEnv.JWT_SECRET);
  });

  it('applies defaults when optional fields are empty or omitted', () => {
    const result = validateEnv({
      PORT: '',
      NODE_ENV: undefined,
      DATABASE_URL: validEnv.DATABASE_URL,
      JWT_SECRET: validEnv.JWT_SECRET,
    });
    expect(result.PORT).toBe(3000);
    expect(result.NODE_ENV).toBe('development');
  });

  it('throws when DATABASE_URL is missing', () => {
    const { DATABASE_URL: _, ...missing } = validEnv;
    expect(() => validateEnv(missing)).toThrow(/DATABASE_URL/);
  });

  it('throws when JWT_SECRET is too short', () => {
    expect(() => validateEnv({ ...validEnv, JWT_SECRET: 'short' })).toThrow(
      /JWT_SECRET/,
    );
  });

  it('throws when PORT is out of range', () => {
    expect(() => validateEnv({ ...validEnv, PORT: '70000' })).toThrow(/PORT/);
  });
});
