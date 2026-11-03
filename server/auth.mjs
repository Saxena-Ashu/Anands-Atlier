import crypto from 'node:crypto';
export function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(pin, salt, 32).toString('hex');
}
export function verifyPin(pin, hash) {
  if (typeof pin !== 'string' || !hash) return false;
  const [salt, value] = hash.split(':');
  const actual = crypto.scryptSync(pin, salt, 32);
  const expected = Buffer.from(value, 'hex');
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}
