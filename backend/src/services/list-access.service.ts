import { FastifyReply } from 'fastify';
import { prisma } from '../models/prisma';

// Replies 404/403 and returns false when the user may not access the list.
export async function ensureListAccess(listId: string, userId: string, reply: FastifyReply) {
  const list = await prisma.list.findUnique({
    where: { id: listId },
    select: { members: { where: { userId }, select: { id: true } } },
  });

  if (!list) {
    reply.status(404).send({ error: 'List not found' });
    return false;
  }

  if (list.members.length === 0) {
    reply.status(403).send({ error: 'You do not have access to this list' });
    return false;
  }

  return true;
}
