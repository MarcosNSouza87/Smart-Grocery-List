import { randomInt } from 'crypto';
import { FastifyRequest, FastifyReply } from 'fastify';
import { Prisma } from '@prisma/client';
import { prisma } from '../models/prisma';
import { ensureListAccess, LIST_ROLE } from '../services/list-access.service';
import { listInclude, serializeList } from '../services/list-serializer';

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// No 0/O or 1/I, which are easy to confuse when typing a code by hand
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

function generateCode() {
  return Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
}

function userIdOf(request: FastifyRequest) {
  return (request.user as { sub: string }).sub;
}

// Creates (or replaces) the list's invite code. Only the owner can do this.
export async function createInvite(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };

  if (!(await ensureListAccess(id, userIdOf(request), reply, { ownerOnly: true }))) return reply;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const list = await prisma.list.update({
        where: { id },
        data: { inviteCode: generateCode(), inviteExpiresAt: new Date(Date.now() + INVITE_TTL_MS) },
        select: { inviteCode: true, inviteExpiresAt: true },
      });
      return reply.status(201).send({ code: list.inviteCode, expiresAt: list.inviteExpiresAt });
    } catch (err) {
      // Code already used by another list: try another one
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') continue;
      throw err;
    }
  }

  return reply.status(500).send({ error: 'Could not generate an invite code' });
}

export async function joinList(request: FastifyRequest, reply: FastifyReply) {
  const userId = userIdOf(request);
  const code = (request.body as { code: string }).code.trim().toUpperCase();

  const found = await prisma.list.findFirst({
    where: { inviteCode: code, inviteExpiresAt: { gt: new Date() } },
    select: { id: true },
  });

  if (!found) {
    return reply.status(404).send({ error: 'Invalid or expired invite code' });
  }

  // Joining twice is harmless. A read + create is used instead of upsert, which
  // runs in a transaction and fails right away on a busy SQLite database.
  const existing = await prisma.listMember.findUnique({
    where: { userId_listId: { userId, listId: found.id } },
  });

  if (!existing) {
    try {
      await prisma.listMember.create({ data: { userId, listId: found.id, role: LIST_ROLE.MEMBER } });
    } catch (err) {
      // Two simultaneous joins: the other one won, which is fine
      if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) throw err;
    }
  }

  const list = await prisma.list.findUniqueOrThrow({ where: { id: found.id }, include: listInclude });
  return reply.send(serializeList(list, userId));
}

export async function leaveList(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const userId = userIdOf(request);

  if (!(await ensureListAccess(id, userId, reply))) return reply;

  const membership = await prisma.listMember.findUniqueOrThrow({
    where: { userId_listId: { userId, listId: id } },
  });

  if (membership.role === LIST_ROLE.OWNER) {
    return reply.status(403).send({ error: 'The owner cannot leave the list; delete it instead' });
  }

  await prisma.listMember.delete({ where: { id: membership.id } });
  return reply.status(204).send();
}

export async function removeMember(request: FastifyRequest, reply: FastifyReply) {
  const { id, userId: targetId } = request.params as { id: string; userId: string };
  const userId = userIdOf(request);

  if (!(await ensureListAccess(id, userId, reply, { ownerOnly: true }))) return reply;

  if (targetId === userId) {
    return reply.status(400).send({ error: 'The owner cannot be removed from the list' });
  }

  const membership = await prisma.listMember.findUnique({
    where: { userId_listId: { userId: targetId, listId: id } },
  });

  if (!membership) {
    return reply.status(404).send({ error: 'Member not found' });
  }

  await prisma.listMember.delete({ where: { id: membership.id } });
  return reply.status(204).send();
}
