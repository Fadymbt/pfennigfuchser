import createError from '@fastify/error';
import type { Transaction } from '../database.ts';
import type { Role } from '../generated/prisma/client.ts';

const UnknownDepartment = createError(
  'UNKNOWN_DEPARTMENT',
  'This department does not exist',
  400,
);
const DepartmentMissing = createError(
  'DEPARTMENT_MISSING',
  'Everyone except an owner needs a department',
  400,
);
const LastOwner = createError(
  'LAST_OWNER',
  'A business needs at least one owner',
  409,
);

type Access = { role: Role; departmentIds: string[] };

// Owners see every department, so only the other roles are assigned to some.
export const checkDepartments = async (
  tx: Transaction,
  businessId: string,
  { role, departmentIds }: Access,
): Promise<string[]> => {
  if (role === 'owner') return [];

  const ids = [...new Set(departmentIds)];
  if (ids.length === 0) throw new DepartmentMissing();

  const known = await tx.department.count({
    where: { businessId, id: { in: ids } },
  });
  if (known !== ids.length) throw new UnknownDepartment();

  return ids;
};

// Makes changes to one team wait for each other. Without it, two owners could
// remove each other at the same moment, and nobody would be left.
export const lockTeam = (tx: Transaction, businessId: string) =>
  tx.$queryRaw`SELECT id FROM businesses WHERE id = ${businessId}::uuid FOR UPDATE`;

export const checkOwnerLeft = async (
  tx: Transaction,
  businessId: string,
): Promise<void> => {
  const owners = await tx.membership.count({
    where: { businessId, role: 'owner' },
  });
  if (owners === 0) throw new LastOwner();
};
