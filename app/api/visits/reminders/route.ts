import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { sendReminder } from '@/lib/reminders';
import { requireApiPermission } from '@/lib/auth/api';
import { z } from 'zod';

const ReminderSchema = z.object({
  visitId: z.string().uuid(),
  type: z.enum(['email', 'sms', 'push']),
  sendReminder: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
  const authorization = await requireApiPermission(request, 'view_leads');
  if (authorization instanceof NextResponse) return authorization;
  const user = authorization;
  const supabase = await createClient();
  const parsed = ReminderSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'Invalid reminder request' }, { status: 400 });
  const { visitId, type, sendReminder: shouldSendReminder } = parsed.data;

  const { data: visit, error: fetchError } = await supabase
    .from('visits')
    .select(`
      *,
      property: listings (title, location),
      lead: leads (first_name, last_name, email, phone),
      agent: profiles (full_name, phone)
    `)
    .eq('id', visitId)
    .eq('agency_id', user.agency_id)
    .single();

  if (fetchError || !visit) {
    return NextResponse.json({ error: 'Visit not found' }, { status: 404 });
  }

  if (shouldSendReminder) {
    const lead = visit.lead;
    const meetingLink = visit.meeting_link;

    const agencyResult = await supabase
      .from('agencies')
      .select('name, logo_url, primary_color, secondary_color')
      .eq('id', visit.agency_id)
      .single();

    const agency = agencyResult.data ? {
      name: agencyResult.data.name,
      logoUrl: agencyResult.data.logo_url,
      primaryColor: agencyResult.data.primary_color,
      secondaryColor: agencyResult.data.secondary_color,
    } : undefined;

    const result = await sendReminder(type, {
      email: lead?.email,
      phone: lead?.phone,
      visitorName: `${lead?.first_name || ''} ${lead?.last_name || ''}`.trim(),
      propertyTitle: visit.property?.title || visit.title,
      propertyLocation: visit.property?.location || visit.location || '',
      scheduledAt: visit.scheduled_at,
      duration: visit.duration || undefined,
      agentName: visit.agent?.full_name || undefined,
      agentPhone: visit.agent?.phone || undefined,
      meetingLink: meetingLink || undefined,
      agency,
    });
    if (!result.sent) {
      const status = result.reason === 'invalid_recipient' ? 400 : 503;
      return NextResponse.json({ error: `${type.toUpperCase()} reminder is unavailable`, reason: result.reason }, { status });
    }

    const { error: reminderUpdateError } = await supabase
    .from('visits')
    .update({ reminder_sent_at: new Date().toISOString() })
      .eq('id', visitId)
      .eq('agency_id', user.agency_id);
    if (reminderUpdateError) {
      return NextResponse.json({ error: 'Reminder was sent but could not be recorded' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Reminder sent' });
  }

  const { error: updateError } = await supabase
    .from('visits')
    .update({ reminder_type: type })
    .eq('id', visitId)
    .eq('agency_id', user.agency_id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function GET(request: NextRequest) {
  const authorization = await requireApiPermission(request, 'view_leads');
  if (authorization instanceof NextResponse) return authorization;
  const user = authorization;
  const supabase = await createClient();
  
  const { data: upcomingVisits, error } = await supabase
    .from('visits')
    .select(`
      *,
      lead: leads (first_name, last_name, email, phone)
    `)
    .gte('scheduled_at', new Date().toISOString())
    .lte('scheduled_at', new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString())
    .eq('reminder_sent_at', null)
    .eq('status', 'scheduled')
    .eq('agency_id', user.agency_id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(upcomingVisits);
}
