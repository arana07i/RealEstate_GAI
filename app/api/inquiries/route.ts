import { NextResponse, type NextRequest } from 'next/server';
import { InquirySchema } from '@/lib/validations';
import { sanitizeText, sanitizeEmail } from '@/lib/utils';
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';
import { sendInquiryNotification } from '@/lib/email';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  const rateLimit = await checkRateLimit(ip, RATE_LIMITS.INQUIRIES);
  if (!rateLimit.available) {
    return NextResponse.json({ error: 'Inquiry service rate limiting is unavailable' }, { status: 503 });
  }

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil((rateLimit.resetTime - Date.now()) / 1000)),
        },
      }
    );
  }

  try {
    const body = await request.json();
    
    const validationResult = InquirySchema.safeParse({
      ...body,
      agency_id: body.agency_id,
    });
    
    if (!validationResult.success) {
      const errorMessages = validationResult.error.errors.map((e) => e.message).join(', ');
      return NextResponse.json({ error: errorMessages }, { status: 400 });
    }

    const { agency_id, property_id, name, email, phone, message } = validationResult.data;

    const supabase = createAdminClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Service unavailable' }, { status: 503 });
    }

    const { data: agency, error: agencyError } = await supabase
      .from('agencies')
      .select('id, subscription_status')
      .eq('id', agency_id)
      .single();

    if (agencyError || !agency) {
      return NextResponse.json({ error: 'Invalid agency' }, { status: 400 });
    }

    if (agency.subscription_status === 'canceled' || agency.subscription_status === 'past_due') {
      return NextResponse.json({ error: 'Agency is not accepting inquiries' }, { status: 403 });
    }

    if (property_id) {
      const { data: property } = await supabase
        .from('listings')
        .select('id')
        .eq('id', property_id)
        .eq('agency_id', agency_id)
        .eq('status', 'active')
        .eq('draft', false)
        .maybeSingle();

      if (!property) {
        return NextResponse.json({ error: 'Property not found' }, { status: 404 });
      }
    }

    const { error } = await supabase.from('inquiries').insert({
      agency_id,
      property_id: property_id || null,
      name: sanitizeText(name),
      email: sanitizeEmail(email),
      phone: sanitizeText(phone),
      message: sanitizeText(message),
      status: 'new',
    });

    if (error) {
      logger.error('Failed to submit inquiry', { error: error.message, property_id });
      return NextResponse.json({ error: 'Failed to submit inquiry' }, { status: 500 });
    }

    const { data: agencyData } = await supabase
      .from('agencies')
      .select('email')
      .eq('id', agency_id)
      .single();
    if (agencyData?.email) {
      sendInquiryNotification(agencyData.email, { name, email, phone, message }).catch((e) =>
        logger.error('Failed to send inquiry notification', { error: e.message })
      );
    }

    return NextResponse.json({ success: true, message: 'Inquiry submitted successfully' });
  } catch (err) {
    logger.error('Invalid request body', { error: (err as Error).message });
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
