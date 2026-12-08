import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const scryptOptions = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const dummyHash = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64, scryptOptions);
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password, storedHash) {
  // Still perform the password calculation for clients without a password.
  const hashToCheck = storedHash || dummyHash;
  const [salt, hash] = hashToCheck.split(':');
  if (!/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{128}$/.test(hash || '')) {
    throw new Error('Invalid stored password hash');
  }

  const actualHash = await scrypt(password, salt, 64, scryptOptions);
  const matches = timingSafeEqual(actualHash, Buffer.from(hash, 'hex'));
  return Boolean(storedHash) && matches;
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}
