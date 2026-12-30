import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const argon2Async = promisify(argon2);

// The minimum that OWASP recommends for argon2id: 19 MiB memory, 2 passes.
const current = { memory: 19_456, passes: 2, parallelism: 1 };

type Cost = typeof current;

const derive = (password: string, salt: Buffer, cost: Cost) =>
  argon2Async('argon2id', {
    message: password,
    nonce: salt,
    tagLength: 32,
    ...cost,
  });

// The settings are stored with the hash, so we can raise them later without
// breaking existing passwords.
export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, current);
  const { memory, passes, parallelism } = current;

  return [
    'argon2id',
    memory,
    passes,
    parallelism,
    salt.toString('base64url'),
    hash.toString('base64url'),
  ].join('$');
};

export const verifyPassword = async (
  password: string,
  stored: string,
): Promise<boolean> => {
  const [, memory, passes, parallelism, salt = '', hash = ''] =
    stored.split('$');

  const actual = await derive(password, Buffer.from(salt, 'base64url'), {
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
  });

  // Takes the same time wherever the first difference is.
  return timingSafeEqual(actual, Buffer.from(hash, 'base64url'));
};
