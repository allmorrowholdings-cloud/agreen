import crypto from 'crypto';

export function normalizePhone(value: string | null | undefined) {
  return String(value || '').replace(/\D/g, '');
}

export function timingSafeTextEqual(a: string | null | undefined, b: string | null | undefined) {
  if (!a || !b) return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

export function sha256(value: string) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
