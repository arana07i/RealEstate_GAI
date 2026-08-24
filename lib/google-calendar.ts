export function getGoogleCalendarConfiguration(): { configured: boolean; missing: string[] } {
  const missing: string[] = [];
  if (!process.env.GOOGLE_CALENDAR_ACCESS_TOKEN) missing.push('GOOGLE_CALENDAR_ACCESS_TOKEN');
  if (!process.env.GOOGLE_CALENDAR_ID) missing.push('GOOGLE_CALENDAR_ID');
  return { configured: missing.length === 0, missing };
}

interface CalendarEventInput {
  title: string;
  description?: string | null;
  start: string;
  end: string;
  location?: string | null;
  attendeeEmail?: string | null;
}

export async function upsertGoogleCalendarEvent(eventId: string | null, input: CalendarEventInput): Promise<string> {
  const configuration = getGoogleCalendarConfiguration();
  if (!configuration.configured) throw new Error('Google Calendar integration is not configured');

  const calendarId = encodeURIComponent(process.env.GOOGLE_CALENDAR_ID!);
  const endpoint = eventId
    ? `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${encodeURIComponent(eventId)}`
    : `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`;
  const response = await fetch(endpoint, {
    method: eventId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GOOGLE_CALENDAR_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: input.title,
      description: input.description || undefined,
      location: input.location || undefined,
      start: { dateTime: input.start },
      end: { dateTime: input.end },
      attendees: input.attendeeEmail ? [{ email: input.attendeeEmail }] : undefined,
    }),
    cache: 'no-store',
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Google Calendar request failed (${response.status}): ${detail.slice(0, 300)}`);
  }
  const result = await response.json() as { id?: string };
  if (!result.id) throw new Error('Google Calendar returned no event id');
  return result.id;
}
