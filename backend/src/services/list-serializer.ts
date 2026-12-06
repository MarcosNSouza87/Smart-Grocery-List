import { LIST_ROLE } from './list-access.service';

// Include this when loading a list that will be sent to the client
export const listInclude = {
  items: true,
  members: { select: { userId: true, role: true, user: { select: { name: true } } } },
} as const;

interface ListWithRelations {
  inviteCode: string | null;
  inviteExpiresAt: Date | null;
  members: { userId: string; role: string; user: { name: string } }[];
  [key: string]: unknown;
}

// Shapes a list for the client. The invite code is only ever shown to the owner.
export function serializeList(list: ListWithRelations, userId: string) {
  const { inviteCode, inviteExpiresAt, members, ...rest } = list;
  const isOwner = members.some((m) => m.userId === userId && m.role === LIST_ROLE.OWNER);

  const invite =
    inviteCode && inviteExpiresAt && inviteExpiresAt > new Date()
      ? { code: inviteCode, expiresAt: inviteExpiresAt }
      : null;

  return {
    ...rest,
    members: members.map((m) => ({ userId: m.userId, role: m.role, name: m.user.name })),
    ...(isOwner && { invite }),
  };
}
