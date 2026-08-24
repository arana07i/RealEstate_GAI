import { NextResponse, type NextRequest } from 'next/server';
import { BillingConfigurationError, createCheckoutSession } from '@/lib/billing';
import { createClient } from '@/lib/supabase/server';
import { getAuthenticatedUser, hasPermission, UnauthorizedError } from '@/lib/auth/authorize';
import { StripeCheckoutSchema } from '@/lib/validations';

export async function GET(request: NextRequest) {
  const success = request.nextUrl.searchParams.get('success');
  const canceled = request.nextUrl.searchParams.get('canceled');

  if (success || canceled) {
    return NextResponse.redirect(new URL(`/admin/billing?success=${success ? '1' : ''}&canceled=${canceled ? '1' : ''}`, request.url));
  }

  return NextResponse.redirect(new URL('/admin/billing', request.url));
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);

    if (!hasPermission(user, 'manage_billing')) {
      return NextResponse.redirect(new URL('/admin/billing?error=forbidden', request.url));
    }

    const supabase = await createClient();

    const { data: agency } = await supabase
      .from('agencies')
      .select('id')
      .eq('id', user.agency_id)
      .single();

    const agencyId = agency?.id;
    if (!agencyId) {
      return NextResponse.redirect(new URL('/onboarding', request.url));
    }

    const contentType = request.headers.get('content-type') ?? '';
    const body = contentType.includes('application/json')
      ? await request.json()
      : Object.fromEntries((await request.formData()).entries());
    const validationResult = StripeCheckoutSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.redirect(new URL('/admin/billing?error=invalid_tier', request.url), 303);
    }

    const { tier: validatedTier } = validationResult.data;
    const idempotencyKey = request.headers.get('idempotency-key')
      || `checkout:${agencyId}:${validatedTier}:${Math.floor(Date.now() / (5 * 60 * 1000))}`;
    const checkoutUrl = await createCheckoutSession(agencyId, validatedTier, idempotencyKey);

    if (checkoutUrl) {
      return NextResponse.redirect(checkoutUrl, 303);
    }

    return NextResponse.redirect(new URL('/admin/billing?error=checkout_unavailable', request.url), 303);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.redirect(new URL('/admin/login', request.url), 303);
    }
    if (error instanceof BillingConfigurationError) {
      return NextResponse.redirect(new URL('/admin/billing?error=billing_unavailable', request.url), 303);
    }
    return NextResponse.redirect(new URL('/admin/billing?error=checkout_failed', request.url), 303);
  }
}
