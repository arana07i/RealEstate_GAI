import { NextResponse, type NextRequest } from 'next/server';
import { logger } from '@/lib/logger';

const CSP_POLICY = [
  "default-src 'self' https: data: blob: 'unsafe-inline' 'unsafe-eval'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.vercel-analytics.com https://vercel-analytics.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: https: blob:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https: wss: https://*.supabase.co wss://*.supabase.co",
  "frame-ancestors *",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': CSP_POLICY,
};

interface SecurityOptions {
  allowIframe?: boolean;
  customPolicy?: string;
}

export function applySecurityHeaders(response: NextResponse, options: SecurityOptions = {}): NextResponse {
  const headers: Record<string, string> = options.customPolicy
    ? { ...SECURITY_HEADERS, 'Content-Security-Policy': options.customPolicy }
    : { ...SECURITY_HEADERS };

  if (process.env.NODE_ENV === 'production' && !options.allowIframe) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains; preload';
  }

  if (options.allowIframe || process.env.NODE_ENV !== 'production') {
    delete headers['X-Frame-Options'];
  } else {
    headers['X-Frame-Options'] = 'SAMEORIGIN';
  }

  Object.entries(headers).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

export async function securityMiddleware(request: NextRequest): Promise<NextResponse> {
  const response = NextResponse.next({ request });
  
  return applySecurityHeaders(response, { allowIframe: true });
}

export function logSecurityEvent(event: string, details: Record<string, unknown>): void {
  logger.warn(`Security Event: ${event}`, {
    ...details,
    timestamp: new Date().toISOString(),
  });
}
