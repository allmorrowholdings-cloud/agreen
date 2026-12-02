import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { basePath } from '@/lib/app-path';
import { publicEnv } from '@/lib/env';

export async function createClient() {
  if (!publicEnv.supabaseUrl || !publicEnv.supabaseKey) throw new Error('Supabase is not configured.');
  const cookieStore = await cookies();
  return createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
    cookieOptions: basePath ? {name: 'agreen-auth', path: basePath} : undefined,
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(cookiesToSet) {
        try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch {}
      }
    }
  });
}
