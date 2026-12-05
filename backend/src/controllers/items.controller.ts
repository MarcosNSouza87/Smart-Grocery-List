import { FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../models/prisma';
import { ensureListAccess } from '../services/list-access.service';

// Replies 404/403 and returns false when the user may not access the item's list.
async function ensureItemAccess(itemId: string, request: FastifyRequest, reply: FastifyReply) {
  const { sub: userId } = request.user as { sub: string };
  const item = await prisma.item.findUnique({ where: { id: itemId }, select: { listId: true } });

  if (!item) {
    reply.status(404).send({ error: 'Item not found' });
    return false;
  }

  return ensureListAccess(item.listId, userId, reply);
}

export async function createItem(request: FastifyRequest, reply: FastifyReply) {
  const { listId } = request.params as { listId: string };
  const { name, category, quantity, unit } = request.body as {
    name: string;
    category?: string;
    quantity?: number;
    unit?: string;
  };

  if (!name) {
    return reply.status(400).send({ error: 'Name is required' });
  }

  const { sub: userId } = request.user as { sub: string };
  if (!(await ensureListAccess(listId, userId, reply))) return reply;

  const item = await prisma.item.create({
    data: { name, category, quantity: quantity ?? 1, unit, listId },
  });

  return reply.status(201).send(item);
}

export async function updateItem(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  // Pick the editable fields explicitly so that listId/id can't be overwritten
  const { name, category, quantity, unit, isPurchased } = request.body as Partial<{
    name: string;
    category: string;
    quantity: number;
    unit: string;
    isPurchased: boolean;
  }>;

  if (!(await ensureItemAccess(id, request, reply))) return reply;

  const item = await prisma.item.update({
    where: { id },
    data: { name, category, quantity, unit, isPurchased },
  });

  return reply.send(item);
}

export async function deleteItem(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };

  if (!(await ensureItemAccess(id, request, reply))) return reply;

  await prisma.item.delete({ where: { id } });

  return reply.status(204).send();
}