import { createClient } from '@supabase/supabase-js';
import { publicEnv, requiredEnv } from '@/lib/env';

export function createAdminClient() {
  return createClient(publicEnv.supabaseUrl || requiredEnv('NEXT_PUBLIC_SUPABASE_URL'), requiredEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
