import type { Database } from '../database.ts';

/** Returns false if nobody has an account with this email. */
export const setOperator = async (
  db: Database,
  email: string,
  isOperator: boolean,
) => {
  const { count } = await db.user.updateMany({
    where: { email: email.trim().toLowerCase() },
    data: { isOperator },
  });
  return count === 1;
};
