import { basePath } from './app-path';
export const publicEnv = {
  appUrl: (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '').replace(basePath ? /\/aGreen$/ : /\/$/, '') + basePath,
  appName: 'aGreen',
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '',
  mapboxToken: process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '',
  googleAuthEnabled: process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH !== 'false'
};

export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function hasSupabaseConfig() {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseKey);
}

export const protectedPaths = [
  '/dashboard','/listings','/matches','/demand','/orders','/move','/impact','/organization','/settings','/admin','/rescue','/exchange','/onboarding','/notifications','/trade-waste','/city','/collector','/events','/hubs','/infrastructure','/learn','/missions','/producer','/trace-center','/wallet'
];
