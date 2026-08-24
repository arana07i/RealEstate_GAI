import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireApiPermission } from '@/lib/auth/api';
import { getGoogleCalendarConfiguration, upsertGoogleCalendarEvent } from '@/lib/google-calendar';
import { z } from 'zod';

export async function POST(request: NextRequest) {
  const authorization = await requireApiPermission(request, 'view_leads');
  if (authorization instanceof NextResponse) return authorization;
  const configuration = getGoogleCalendarConfiguration();
  if (!configuration.configured) {
    return NextResponse.json({ error: 'Google Calendar integration unavailable', missing: configuration.missing }, { status: 503 });
  }

  const parsed = z.object({ visitId: z.string().uuid() }).safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: 'visitId is required' }, { status: 400 });
  const user = authorization;
  const supabase = await createClient();
  const { data: visit, error } = await supabase
    .from('visits')
    .select('id, title, description, scheduled_at, duration, location, meeting_link, google_calendar_event_id, lead:leads(email)')
    .eq('id', parsed.data.visitId)
    .eq('agency_id', user.agency_id)
    .single();
  if (error || !visit) return NextResponse.json({ error: 'Visit not found' }, { status: 404 });

  try {
    const lead = visit.lead as { email?: string | null } | { email?: string | null }[] | null | undefined;
    const attendeeEmail = Array.isArray(lead) ? lead[0]?.email ?? undefined : lead?.email ?? undefined;
    const eventId = await upsertGoogleCalendarEvent(visit.google_calendar_event_id, {
      title: visit.title,
      description: visit.description,
      start: visit.scheduled_at,
      end: new Date(new Date(visit.scheduled_at).getTime() + visit.duration * 60000).toISOString(),
      location: visit.location,
      attendeeEmail,
    });
    const { error: updateError } = await supabase
      .from('visits')
      .update({ google_calendar_event_id: eventId })
      .eq('id', visit.id)
      .eq('agency_id', user.agency_id);
    if (updateError) return NextResponse.json({ error: 'Calendar event created but visit could not be updated' }, { status: 500 });
    return NextResponse.json({ success: true, eventId });
  } catch (error) {
    return NextResponse.json({ error: 'Google Calendar request failed', detail: (error as Error).message }, { status: 502 });
  }
}

export async function GET(request: NextRequest) {
  const authorization = await requireApiPermission(request, 'view_leads');
  if (authorization instanceof NextResponse) return authorization;
  const configuration = getGoogleCalendarConfiguration();
  if (!configuration.configured) {
    return NextResponse.json({ error: 'Google Calendar integration unavailable', missing: configuration.missing }, { status: 503 });
  }
  const user = authorization;
  const supabase = await createClient();
  
  const { data: syncedVisits, error } = await supabase
    .from('visits')
    .select('id, google_calendar_event_id')
    .eq('agency_id', user.agency_id)
    .eq('google_calendar_event_id', { gt: null })
    .neq('google_calendar_event_id', '');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(syncedVisits);
}
