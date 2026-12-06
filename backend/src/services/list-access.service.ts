import { FastifyReply } from 'fastify';
import { prisma } from '../models/prisma';

export const LIST_ROLE = { OWNER: 'OWNER', MEMBER: 'MEMBER' } as const;

// Replies 404/403 and returns false when the user may not access the list.
// With ownerOnly, plain members are rejected too.
export async function ensureListAccess(
  listId: string,
  userId: string,
  reply: FastifyReply,
  options: { ownerOnly?: boolean } = {},
) {
  const list = await prisma.list.findUnique({
    where: { id: listId },
    select: { members: { where: { userId }, select: { role: true } } },
  });

  if (!list) {
    reply.status(404).send({ error: 'List not found' });
    return false;
  }

  const membership = list.members[0];

  if (!membership) {
    reply.status(403).send({ error: 'You do not have access to this list' });
    return false;
  }

  if (options.ownerOnly && membership.role !== LIST_ROLE.OWNER) {
    reply.status(403).send({ error: 'Only the list owner can do this' });
    return false;
  }

  return true;
}
