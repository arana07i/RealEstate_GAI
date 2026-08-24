import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { SupabaseUserRoleData } from '@/lib/types';

// Simple in-memory cache for agency lookups (cleared on each deploy)
const agencyCache = new Map<string, string>();

export async function updateSession(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { pathname, hostname } = request.nextUrl;
  const isAdminRoute = pathname.startsWith('/admin');
  const isAdminApiRoute = pathname.startsWith('/api/admin');
  const isLoginPage = pathname === '/admin/login';
  const isOnboardingRoute = pathname.startsWith('/onboarding');
  const isUserManagementRoute = pathname.startsWith('/admin/users');

  // Only fetch user for protected routes to avoid unnecessary DB calls
  let user = null;
  if (isAdminRoute || isAdminApiRoute || isLoginPage || isOnboardingRoute) {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    user = authUser;
  }

  // Extract agency slug from subdomain or custom domain header
  let agencySlug: string | null = null;
  const hostParts = hostname.split('.');
  if (hostParts.length > 2) {
    agencySlug = hostParts[0];
  }

  const customDomain = request.headers.get('x-agency-domain');
  const lookupKey = agencySlug ?? customDomain;

  // Get agency with caching
  let agencyId: string | null = null;
  if (lookupKey) {
    if (agencyCache.has(lookupKey)) {
      agencyId = agencyCache.get(lookupKey) ?? null;
    } else {
      const { data: agency } = await supabase
        .from('agencies')
        .select('id')
        .eq('slug', lookupKey)
        .single();
      agencyId = agency?.id ?? null;
      if (agencyId) {
        agencyCache.set(lookupKey, agencyId);
      }
    }
  }

  let userRole: string | null = null;
  let userAgencyId: string | null = null;
  let isSuperAdmin = false;

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('agency_id')
      .eq('id', user.id)
      .single();

    userAgencyId = profile?.agency_id ?? null;

    const { data: userRoleData } = await supabase
      .from('user_roles')
      .select(`
        role_id,
        agency_id,
        roles (name)
      `)
      .eq('user_id', user.id);

    if (userRoleData && userRoleData.length > 0) {
      const roles = userRoleData as SupabaseUserRoleData[];
      const primaryRole = roles.find((ur) => ur.agency_id === (agencyId || userAgencyId)) || roles[0];
      const rolesObj = primaryRole?.roles;
      userRole = Array.isArray(rolesObj) ? rolesObj[0]?.name : typeof rolesObj === 'object' && rolesObj?.name ? rolesObj.name : null;
      isSuperAdmin = userRole === 'super_admin';
    }

    // RBAC: Verify user has access to this agency
    if (agencyId && !isSuperAdmin) {
      if (userAgencyId !== agencyId) {
        const url = request.nextUrl.clone();
        url.pathname = '/admin/login';
        url.searchParams.set('error', 'access_denied');
        return NextResponse.redirect(url);
      }
    }

    // RBAC: Protect user management routes
    if (isUserManagementRoute && !isSuperAdmin && userRole !== 'agency_admin') {
      const url = request.nextUrl.clone();
      url.pathname = '/admin';
      url.searchParams.set('error', 'forbidden');
      return NextResponse.redirect(url);
    }
  }

  // Set agency context for authenticated requests
  if (user && agencyId) {
    supabaseResponse.cookies.set('x-agency-id', agencyId, { httpOnly: true, secure: true });
  }

  // Set role context
  if (userRole) {
    supabaseResponse.headers.set('x-user-role', userRole);
  }
  if (userAgencyId) {
    supabaseResponse.headers.set('x-user-agency-id', userAgencyId);
  }

  // Redirect logic
  if (isAdminApiRoute && !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (isAdminRoute && !isLoginPage && !isOnboardingRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }

  if (isLoginPage && user) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin';
    return NextResponse.redirect(url);
  }

  // Make agency data available to downstream handlers
  const requestHeaders = new Headers(request.headers);
  if (agencyId) {
    requestHeaders.set('x-agency-id', agencyId);
  }
  if (userRole) {
    requestHeaders.set('x-user-role', userRole);
  }

  supabaseResponse.headers.set('x-agency-id', agencyId ?? '');
  supabaseResponse.headers.set('x-user-role', userRole ?? '');
  supabaseResponse.headers.set('x-user-agency-id', userAgencyId ?? '');

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/api/:path*',
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
