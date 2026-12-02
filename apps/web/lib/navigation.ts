export function safeNextPath(value: string | null | undefined, fallback = '/entry') {
  if (!value) return fallback;
  if (!value.startsWith('/') || value.startsWith('//')) return fallback;
  try {
    const decoded = decodeURIComponent(value);
    if (!decoded.startsWith('/') || decoded.startsWith('//')) return fallback;
  } catch {
    return fallback;
  }
  return value;
}

export function postAuthEntryPath(value: string | null | undefined) {
  const next = safeNextPath(value, '');
  if (!next || next === '/entry' || next.startsWith('/entry?')) return '/entry';
  return `/entry?next=${encodeURIComponent(next)}`;
}
