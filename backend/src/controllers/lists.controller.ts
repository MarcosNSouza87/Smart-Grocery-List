import { FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../models/prisma';
import { ensureListAccess, LIST_ROLE } from '../services/list-access.service';
import { listInclude, serializeList } from '../services/list-serializer';

interface AuthPayload {
  sub: string;
  email: string;
}

export async function createList(request: FastifyRequest, reply: FastifyReply) {
  const { name } = request.body as { name: string };
  const { sub: userId } = request.user as AuthPayload;

  if (!name) {
    return reply.status(400).send({ error: 'Name is required' });
  }

  const list = await prisma.list.create({
    data: {
      name,
      members: {
        create: { userId, role: LIST_ROLE.OWNER },
      },
    },
    include: listInclude,
  });

  return reply.status(201).send(serializeList(list, userId));
}

export async function getMyLists(request: FastifyRequest, reply: FastifyReply) {
  const { sub: userId } = request.user as AuthPayload;

  const lists = await prisma.list.findMany({
    where: { members: { some: { userId } } },
    include: listInclude,
  });

  return reply.send(lists.map((list) => serializeList(list, userId)));
}

export async function getListById(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const { sub: userId } = request.user as AuthPayload;

  if (!(await ensureListAccess(id, userId, reply))) return reply;

  const list = await prisma.list.findUnique({
    where: { id },
    include: listInclude,
  });

  if (!list) {
    return reply.status(404).send({ error: 'List not found' });
  }

  return reply.send(serializeList(list, userId));
}

export async function updateList(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const { sub: userId } = request.user as AuthPayload;
  const { name } = request.body as { name?: string };

  if (!name) {
    return reply.status(400).send({ error: 'Name is required' });
  }

  if (!(await ensureListAccess(id, userId, reply))) return reply;

  const list = await prisma.list.update({
    where: { id },
    data: { name },
    include: listInclude,
  });

  return reply.send(serializeList(list, userId));
}

export async function deleteList(request: FastifyRequest, reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const { sub: userId } = request.user as AuthPayload;

  if (!(await ensureListAccess(id, userId, reply, { ownerOnly: true }))) return reply;

  await prisma.item.deleteMany({ where: { listId: id } });
  await prisma.listMember.deleteMany({ where: { listId: id } });
  await prisma.list.delete({ where: { id } });

  return reply.status(204).send();
}