import { createAdminClient } from '@/lib/supabase/admin';
import { sha256 } from '@/lib/security';

export async function beginWebhookEvent(provider: string, eventId: string, raw: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.from('webhook_events').insert({
    provider,
    event_id: eventId,
    payload_hash: sha256(raw),
    status: 'received'
  }).select('id,status').maybeSingle();
  if (error) {
    if ((error as any).code === '23505') return { duplicate: true, id: null as string | null };
    throw error;
  }
  return { duplicate: false, id: data?.id || null };
}

export async function finishWebhookEvent(id: string | null, status: 'processed'|'ignored'|'failed', detail?: Record<string, unknown>) {
  if (!id) return;
  const admin = createAdminClient();
  await admin.from('webhook_events').update({ status, processed_at: new Date().toISOString(), detail: detail || {} }).eq('id', id);
}
