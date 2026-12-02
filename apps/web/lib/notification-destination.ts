export type NotificationData = Record<string, unknown> | null | undefined;

function safeId(value: unknown) {
  return typeof value === 'string' && /^[0-9a-f-]{20,}$/i.test(value) ? value : null;
}

export function notificationDestination(data: NotificationData): string | null {
  if (!data || typeof data !== 'object') return null;
  const href = typeof data.href === 'string' ? data.href.trim() : '';
  if (href.startsWith('/') && !href.startsWith('//')) return href;

  const offerId = safeId(data.offer_id);
  if (offerId) return `/orders/offers/${offerId}`;
  const orderId = safeId(data.order_id);
  if (orderId) return `/orders/${orderId}`;
  const listingId = safeId(data.listing_id);
  if (listingId) return `/listings/${listingId}`;
  if (safeId(data.match_id)) return '/matches';
  return null;
}

export function notificationActionLabel(data: NotificationData): string | null {
  if (data && typeof data === 'object' && typeof data.action_label === 'string' && data.action_label.trim()) {
    return data.action_label.trim();
  }
  if (data && typeof data === 'object' && data.offer_id) return 'Review offer';
  if (data && typeof data === 'object' && data.order_id) return 'View order';
  if (data && typeof data === 'object' && data.listing_id) return 'View listing';
  if (data && typeof data === 'object' && data.match_id) return 'View matches';
  return null;
}
