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

async function createUser() {
  const email = `perm-user-${Date.now()}-${Math.random()}@example.com`;
  const password = '123456';

  await app.inject({ method: 'POST', url: '/users', payload: { name: 'Perm User', email, password } });
  const login = await app.inject({ method: 'POST', url: '/auth/login', payload: { email, password } });

  const { access_token, user } = login.json();
  return { token: access_token as string, id: user.id as string };
}

async function setup() {
  const owner = await createUser();
  const intruder = await createUser();
  const list = (await call(owner.token, 'POST', '/lists', { name: 'Private' })).json();
  const item = (await call(owner.token, 'POST', `/lists/${list.id}/items`, { name: 'Rice' })).json();
  return { owner, intruder, list, item };
}

describe('non-members', () => {
  it('cannot read the list', async () => {
    const { intruder, list } = await setup();
    const response = await call(intruder.token, 'GET', `/lists/${list.id}`);
    expect(response.statusCode).toBe(403);
    expect(response.json().items).toBeUndefined();
  });

  it('cannot delete the list or its items', async () => {
    const { intruder, list, item } = await setup();
    const response = await call(intruder.token, 'DELETE', `/lists/${list.id}`);
    expect(response.statusCode).toBe(403);
    expect(await prisma.list.findUnique({ where: { id: list.id } })).not.toBeNull();
    expect(await prisma.item.findUnique({ where: { id: item.id } })).not.toBeNull();
  });

  it('cannot add items', async () => {
    const { intruder, list } = await setup();
    const response = await call(intruder.token, 'POST', `/lists/${list.id}/items`, { name: 'Spam' });
    expect(response.statusCode).toBe(403);
    expect(await prisma.item.count({ where: { listId: list.id } })).toBe(1);
  });

  it('cannot update items', async () => {
    const { intruder, item } = await setup();
    const response = await call(intruder.token, 'PATCH', `/items/${item.id}`, { name: 'Hacked' });
    expect(response.statusCode).toBe(403);
    expect((await prisma.item.findUnique({ where: { id: item.id } }))?.name).toBe('Rice');
  });

  it('cannot delete items', async () => {
    const { intruder, item } = await setup();
    const response = await call(intruder.token, 'DELETE', `/items/${item.id}`);
    expect(response.statusCode).toBe(403);
    expect(await prisma.item.findUnique({ where: { id: item.id } })).not.toBeNull();
  });
});

describe('invited members', () => {
  it('can read the list and manage its items', async () => {
    const { intruder: member, list, item } = await setup();
    await prisma.listMember.create({ data: { userId: member.id, listId: list.id } });

    expect((await call(member.token, 'GET', `/lists/${list.id}`)).statusCode).toBe(200);
    expect((await call(member.token, 'POST', `/lists/${list.id}/items`, { name: 'Milk' })).statusCode).toBe(201);
    expect((await call(member.token, 'PATCH', `/items/${item.id}`, { isPurchased: true })).statusCode).toBe(200);
    expect((await call(member.token, 'DELETE', `/items/${item.id}`)).statusCode).toBe(204);
  });
});

describe('list ownership', () => {
  async function sharedList() {
    const ctx = await setup();
    await prisma.listMember.create({ data: { userId: ctx.intruder.id, listId: ctx.list.id } });
    return { ...ctx, member: ctx.intruder };
  }

  it('makes the creator the owner', async () => {
    const { owner, list } = await setup();
    const membership = await prisma.listMember.findFirst({ where: { listId: list.id, userId: owner.id } });
    expect(membership?.role).toBe('OWNER');
  });

  it('does not let a plain member delete the list', async () => {
    const { member, list } = await sharedList();
    const response = await call(member.token, 'DELETE', `/lists/${list.id}`);
    expect(response.statusCode).toBe(403);
    expect(await prisma.list.findUnique({ where: { id: list.id } })).not.toBeNull();
  });

  it('lets a member rename the list', async () => {
    const { member, list } = await sharedList();
    const response = await call(member.token, 'PATCH', `/lists/${list.id}`, { name: 'Renamed' });
    expect(response.statusCode).toBe(200);
  });

  it('lets the owner delete the list', async () => {
    const { owner, list } = await sharedList();
    const response = await call(owner.token, 'DELETE', `/lists/${list.id}`);
    expect(response.statusCode).toBe(204);
  });

  it('exposes members and roles so the app can tell who owns the list', async () => {
    const { owner, member, list } = await sharedList();
    const body = (await call(member.token, 'GET', `/lists/${list.id}`)).json();
    expect(body.members).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ userId: owner.id, role: 'OWNER' }),
        expect.objectContaining({ userId: member.id, role: 'MEMBER' }),
      ]),
    );
  });

  it('passes ownership on when the owner deletes their account', async () => {
    const { owner, member, list } = await sharedList();
    expect((await call(owner.token, 'DELETE', `/users/${owner.id}`)).statusCode).toBe(204);

    const remaining = await prisma.listMember.findMany({ where: { listId: list.id } });
    expect(remaining).toHaveLength(1);
    expect(remaining[0].userId).toBe(member.id);
    expect(remaining[0].role).toBe('OWNER');
  });
});

describe('item updates', () => {
  it('cannot move an item to another list', async () => {
    const { owner, intruder, list, item } = await setup();
    const other = (await call(intruder.token, 'POST', '/lists', { name: 'Other' })).json();

    await call(owner.token, 'PATCH', `/items/${item.id}`, { name: 'Beans', listId: other.id });

    expect((await prisma.item.findUnique({ where: { id: item.id } }))?.listId).toBe(list.id);
  });
});

describe('missing resources', () => {
  it('returns 404', async () => {
    const { token } = await createUser();

    expect((await call(token, 'DELETE', '/lists/missing')).statusCode).toBe(404);
    expect((await call(token, 'POST', '/lists/missing/items', { name: 'X' })).statusCode).toBe(404);
    expect((await call(token, 'PATCH', '/items/missing', { name: 'X' })).statusCode).toBe(404);
    expect((await call(token, 'DELETE', '/items/missing')).statusCode).toBe(404);
  });
});
