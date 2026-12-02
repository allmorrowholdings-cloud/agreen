import { createBrowserClient } from '@supabase/ssr';
import { basePath } from '@/lib/app-path';
import { publicEnv } from '@/lib/env';

export function createClient() {
  if (!publicEnv.supabaseUrl || !publicEnv.supabaseKey) throw new Error('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');
  return createBrowserClient(publicEnv.supabaseUrl, publicEnv.supabaseKey, {cookieOptions: basePath ? {name: 'agreen-auth', path: basePath} : undefined});
}
