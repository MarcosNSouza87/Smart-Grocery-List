import { describe, it, expect, afterEach } from 'vitest';
import { buildApp } from '../src/app';

async function register(app: Awaited<ReturnType<typeof buildApp>>) {
  const email = `sec-${Date.now()}-${Math.random()}@example.com`;
  await app.inject({ method: 'POST', url: '/users', payload: { name: 'Sec', email, password: '123456' } });
  return email;
}

describe('JWT', () => {
  it('refuses to start without JWT_SECRET', async () => {
    const secret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;
    try {
      await expect(buildApp()).rejects.toThrow('JWT_SECRET');
    } finally {
      process.env.JWT_SECRET = secret;
    }
  });

  it('issues tokens that expire in 7 days by default', async () => {
    const app = await buildApp();
    const email = await register(app);
    const login = await app.inject({ method: 'POST', url: '/auth/login', payload: { email, password: '123456' } });
    const { exp, iat } = app.jwt.decode(login.json().access_token) as { exp: number; iat: number };
    expect(exp - iat).toBe(7 * 24 * 60 * 60);
    await app.close();
  });

  it('rejects an expired token', async () => {
    const app = await buildApp();
    const token = app.jwt.sign({ sub: 'someone', email: 'a@b.c' }, { expiresIn: '1s' });
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const response = await app.inject({ method: 'GET', url: '/lists', headers: { authorization: `Bearer ${token}` } });
    expect(response.statusCode).toBe(401);
    await app.close();
  });
});

describe('rate limiting', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  afterEach(() => app.close());

  it('blocks repeated login attempts', async () => {
    app = await buildApp({ rateLimit: true });
    const attempt = () =>
      app.inject({ method: 'POST', url: '/auth/login', payload: { email: 'nobody@example.com', password: 'wrong' } });

    const statuses = [];
    for (let i = 0; i < 12; i++) statuses.push((await attempt()).statusCode);

    expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true);
    expect(statuses.slice(10)).toEqual([429, 429]);
  });

  it('blocks guessing invite codes', async () => {
    app = await buildApp({ rateLimit: true });
    const email = await register(app);
    const { access_token } = (await app.inject({ method: 'POST', url: '/auth/login', payload: { email, password: '123456' } })).json();

    const statuses = [];
    for (let i = 0; i < 12; i++) {
      const r = await app.inject({ method: 'POST', url: '/lists/join', payload: { code: 'ZZZZZZ' }, headers: { authorization: `Bearer ${access_token}` } });
      statuses.push(r.statusCode);
    }
    expect(statuses.slice(0, 10).every((s) => s === 404)).toBe(true);
    expect(statuses.slice(10)).toEqual([429, 429]);
  });

  it('does not limit routes that did not opt in', async () => {
    app = await buildApp({ rateLimit: true });
    for (let i = 0; i < 30; i++) {
      expect((await app.inject({ method: 'GET', url: '/health' })).statusCode).toBe(200);
    }
  });
});

describe('CORS', () => {
  it('only allows the origins in CORS_ORIGIN', async () => {
    process.env.CORS_ORIGIN = 'https://app.example.com';
    try {
      const app = await buildApp();
      const preflight = (origin: string) =>
        app.inject({ method: 'OPTIONS', url: '/lists', headers: { origin, 'access-control-request-method': 'GET' } });

      expect((await preflight('https://app.example.com')).headers['access-control-allow-origin']).toBe('https://app.example.com');
      expect((await preflight('https://evil.example.com')).headers['access-control-allow-origin']).toBeUndefined();
      await app.close();
    } finally {
      delete process.env.CORS_ORIGIN;
    }
  });
});
