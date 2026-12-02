import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { basePath } from '@/lib/app-path';
import { publicEnv, protectedPaths } from '@/lib/env';

export async function updateSession(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/') && !['GET','HEAD','OPTIONS'].includes(request.method)) {
    const origin=request.headers.get('origin');
    if(origin && origin!==request.nextUrl.origin) return NextResponse.json({error:'Cross-origin request blocked.'},{status:403});
  }
  if (!publicEnv.supabaseUrl || !publicEnv.supabaseKey) return NextResponse.next({ request });
  let response = NextResponse.next({ request });
  const supabase = createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseKey, {
    cookieOptions: basePath ? {name: 'agreen-auth', path: basePath} : undefined,
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      }
    }
  });
  const { data: { user } } = await supabase.auth.getUser();
  const pathname = request.nextUrl.pathname;
  const redirectWithCookies = (url: URL) => {
    const target = NextResponse.redirect(url);
    response.cookies.getAll().forEach(cookie => {
      target.cookies.set(cookie);
    });
    return target;
  };
  const needsAuth = protectedPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (needsAuth && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/signin';
    url.search = '';
    url.searchParams.set('next', pathname + request.nextUrl.search);
    return redirectWithCookies(url);
  }
  if (user && (pathname === '/signin' || pathname === '/signup')) {
    const url = request.nextUrl.clone();
    url.pathname = '/entry';
    url.search = '';
    return redirectWithCookies(url);
  }
  return response;
}
