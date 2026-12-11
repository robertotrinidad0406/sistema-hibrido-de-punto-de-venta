import bcrypt from 'bcryptjs';

export const MAX_BCRYPT_PASSWORD_BYTES = 72;
const SALT_ROUNDS = 12;

export function isBcryptHash(hash: string): boolean {
  return /^\$2[aby]\$\d\d\$/.test(hash);
}

export async function hashPassword(password: string): Promise<string> {
  if (Buffer.byteLength(password, 'utf8') > MAX_BCRYPT_PASSWORD_BYTES) {
    throw new RangeError('bcrypt passwords cannot exceed 72 UTF-8 bytes.');
  }
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyBcryptPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
