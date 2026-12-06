import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';
import { prisma } from '../src/models/prisma';

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp();
  await app.ready();
});

afterAll(async () => {
  await prisma.$disconnect();
  await app.close();
});

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

function call(token: string, method: Method, url: string, payload?: object) {
  return app.inject({ method, url, payload, headers: { authorization: `Bearer ${token}` } });
}

async function createUser(name = 'Share User') {
  const email = `share-${Date.now()}-${Math.random()}@example.com`;
  await app.inject({ method: 'POST', url: '/users', payload: { name, email, password: '123456' } });
  const login = await app.inject({ method: 'POST', url: '/auth/login', payload: { email, password: '123456' } });
  const { access_token, user } = login.json();
  return { token: access_token as string, id: user.id as string };
}

async function setup() {
  const owner = await createUser('Olivia Owner');
  const guest = await createUser('Gabi Guest');
  const list = (await call(owner.token, 'POST', '/lists', { name: 'Shared' })).json();
  return { owner, guest, list };
}

async function inviteCode(token: string, listId: string) {
  const response = await call(token, 'POST', `/lists/${listId}/invite`);
  return response.json().code as string;
}

describe('POST /lists/:id/invite', () => {
  it('gives the owner a short code that expires in about a week', async () => {
    const { owner, list } = await setup();
    const response = await call(owner.token, 'POST', `/lists/${list.id}/invite`);
    const { code, expiresAt } = response.json();

    expect(response.statusCode).toBe(201);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    const days = (new Date(expiresAt).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThanOrEqual(7);
  });

  it('is refused for plain members and for outsiders', async () => {
    const { owner, guest, list } = await setup();
    const code = await inviteCode(owner.token, list.id);
    await call(guest.token, 'POST', '/lists/join', { code });

    expect((await call(guest.token, 'POST', `/lists/${list.id}/invite`)).statusCode).toBe(403);

    const outsider = await createUser();
    expect((await call(outsider.token, 'POST', `/lists/${list.id}/invite`)).statusCode).toBe(403);
  });

  it('replaces the previous code when generated again', async () => {
    const { owner, guest, list } = await setup();
    const oldCode = await inviteCode(owner.token, list.id);
    const newCode = await inviteCode(owner.token, list.id);

    expect(newCode).not.toBe(oldCode);
    expect((await call(guest.token, 'POST', '/lists/join', { code: oldCode })).statusCode).toBe(404);
    expect((await call(guest.token, 'POST', '/lists/join', { code: newCode })).statusCode).toBe(200);
  });
});

describe('POST /lists/join', () => {
  it('adds the guest as a member and makes them visible to the owner', async () => {
    const { owner, guest, list } = await setup();
    const code = await inviteCode(owner.token, list.id);

    const joined = await call(guest.token, 'POST', '/lists/join', { code });
    expect(joined.statusCode).toBe(200);
    expect(joined.json().id).toBe(list.id);

    const seenByOwner = (await call(owner.token, 'GET', `/lists/${list.id}`)).json();
    expect(seenByOwner.members).toEqual(
      expect.arrayContaining([
        { userId: owner.id, role: 'OWNER', name: 'Olivia Owner' },
        { userId: guest.id, role: 'MEMBER', name: 'Gabi Guest' },
      ]),
    );
  });

  it('lets the new member see the list and its items', async () => {
    const { owner, guest, list } = await setup();
    await call(owner.token, 'POST', `/lists/${list.id}/items`, { name: 'Rice' });
    await call(guest.token, 'POST', '/lists/join', { code: await inviteCode(owner.token, list.id) });

    const mine = (await call(guest.token, 'GET', '/lists')).json();
    expect(mine.map((l: any) => l.id)).toContain(list.id);
    expect((await call(guest.token, 'GET', `/lists/${list.id}`)).json().items).toHaveLength(1);
  });

  it('accepts lowercase codes with extra spaces', async () => {
    const { owner, guest, list } = await setup();
    const code = await inviteCode(owner.token, list.id);
    const response = await call(guest.token, 'POST', '/lists/join', { code: `  ${code.toLowerCase()} ` });
    expect(response.statusCode).toBe(200);
  });

  it('is idempotent and never demotes the owner', async () => {
    const { owner, guest, list } = await setup();
    const code = await inviteCode(owner.token, list.id);

    await call(guest.token, 'POST', '/lists/join', { code });
    await call(guest.token, 'POST', '/lists/join', { code });
    await call(owner.token, 'POST', '/lists/join', { code });

    const members = await prisma.listMember.findMany({ where: { listId: list.id } });
    expect(members).toHaveLength(2);
    expect(members.find((m) => m.userId === owner.id)?.role).toBe('OWNER');
  });

  it('rejects unknown and expired codes', async () => {
    const { owner, guest, list } = await setup();
    expect((await call(guest.token, 'POST', '/lists/join', { code: 'ZZZZZZ' })).statusCode).toBe(404);

    const code = await inviteCode(owner.token, list.id);
    await prisma.list.update({ where: { id: list.id }, data: { inviteExpiresAt: new Date(Date.now() - 1000) } });
    expect((await call(guest.token, 'POST', '/lists/join', { code })).statusCode).toBe(404);
  });

  it('requires authentication and a code', async () => {
    const { guest } = await setup();
    expect((await app.inject({ method: 'POST', url: '/lists/join', payload: { code: 'ABC234' } })).statusCode).toBe(401);
    expect((await call(guest.token, 'POST', '/lists/join', {})).statusCode).toBe(400);
  });
});

describe('invite code visibility', () => {
  it('is shown to the owner only', async () => {
    const { owner, guest, list } = await setup();
    const code = await inviteCode(owner.token, list.id);
    await call(guest.token, 'POST', '/lists/join', { code });

    expect((await call(owner.token, 'GET', `/lists/${list.id}`)).json().invite.code).toBe(code);

    const guestView = [
      (await call(guest.token, 'GET', `/lists/${list.id}`)).json(),
      (await call(guest.token, 'GET', '/lists')).json()[0],
      (await call(guest.token, 'PATCH', `/lists/${list.id}`, { name: 'Renamed' })).json(),
    ];
    for (const view of guestView) {
      expect(view.invite).toBeUndefined();
      expect(view.inviteCode).toBeUndefined();
      expect(JSON.stringify(view)).not.toContain(code);
    }
  });

  it('is null once it has expired', async () => {
    const { owner, list } = await setup();
    await inviteCode(owner.token, list.id);
    await prisma.list.update({ where: { id: list.id }, data: { inviteExpiresAt: new Date(Date.now() - 1000) } });
    expect((await call(owner.token, 'GET', `/lists/${list.id}`)).json().invite).toBeNull();
  });
});

describe('leaving and removing members', () => {
  async function shared() {
    const ctx = await setup();
    await call(ctx.guest.token, 'POST', '/lists/join', { code: await inviteCode(ctx.owner.token, ctx.list.id) });
    return ctx;
  }

  it('lets a member leave and lose access', async () => {
    const { guest, list } = await shared();
    expect((await call(guest.token, 'DELETE', `/lists/${list.id}/members/me`)).statusCode).toBe(204);
    expect((await call(guest.token, 'GET', `/lists/${list.id}`)).statusCode).toBe(403);
  });

  it('does not let the owner leave', async () => {
    const { owner, list } = await shared();
    expect((await call(owner.token, 'DELETE', `/lists/${list.id}/members/me`)).statusCode).toBe(403);
  });

  it('lets the owner remove a member', async () => {
    const { owner, guest, list } = await shared();
    expect((await call(owner.token, 'DELETE', `/lists/${list.id}/members/${guest.id}`)).statusCode).toBe(204);
    expect((await call(guest.token, 'GET', `/lists/${list.id}`)).statusCode).toBe(403);
  });

  it('does not let a member remove anyone', async () => {
    const { owner, guest, list } = await shared();
    expect((await call(guest.token, 'DELETE', `/lists/${list.id}/members/${owner.id}`)).statusCode).toBe(403);
  });

  it('does not let the owner remove themselves, and 404s on strangers', async () => {
    const { owner, list } = await shared();
    expect((await call(owner.token, 'DELETE', `/lists/${list.id}/members/${owner.id}`)).statusCode).toBe(400);
    expect((await call(owner.token, 'DELETE', `/lists/${list.id}/members/nobody`)).statusCode).toBe(404);
  });
});
