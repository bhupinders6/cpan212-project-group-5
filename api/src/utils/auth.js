import bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';

export async function hashPassword(password) {
  return await bcrypt.hash(password, 10);
}

export async function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  return await bcrypt.compare(password, storedHash);
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}
