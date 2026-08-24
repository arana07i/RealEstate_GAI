import { sendVisitConfirmation } from '@/lib/email';

export type ReminderChannel = 'email' | 'sms' | 'push';

export interface ReminderPayload {
  email?: string | null;
  phone?: string | null;
  visitorName: string;
  propertyTitle: string;
  propertyLocation: string;
  scheduledAt: string;
  duration?: number;
  agentName?: string;
  agentPhone?: string;
  meetingLink?: string;
  agency?: {
    name: string;
    logoUrl?: string | null;
    primaryColor?: string | null;
    secondaryColor?: string | null;
  };
}

export type ReminderResult =
  | { sent: true }
  | { sent: false; reason: 'not_configured' | 'invalid_recipient' | 'provider_error' };

export async function sendReminder(channel: ReminderChannel, payload: ReminderPayload): Promise<ReminderResult> {
  if (channel === 'email') {
    if (!payload.email) return { sent: false, reason: 'invalid_recipient' };
    const sent = await sendVisitConfirmation(payload.email, {
      visitorName: payload.visitorName,
      visitorEmail: payload.email,
      visitorPhone: payload.phone || undefined,
      propertyTitle: payload.propertyTitle,
      propertyLocation: payload.propertyLocation,
      scheduledAt: payload.scheduledAt,
      duration: payload.duration,
      agentName: payload.agentName,
      agentPhone: payload.agentPhone,
      meetingLink: payload.meetingLink,
    }, payload.agency
      ? {
          name: payload.agency.name,
          logoUrl: payload.agency.logoUrl ?? undefined,
          primaryColor: payload.agency.primaryColor ?? undefined,
          secondaryColor: payload.agency.secondaryColor ?? undefined,
        }
      : undefined);
    return sent ? { sent: true } : { sent: false, reason: 'not_configured' };
  }

  if (channel === 'sms') {
    return sendSmsReminder(payload);
  }

  return { sent: false, reason: 'not_configured' };
}

async function sendSmsReminder(payload: ReminderPayload): Promise<ReminderResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!accountSid || !authToken || !from) return { sent: false, reason: 'not_configured' };
  if (!payload.phone) return { sent: false, reason: 'invalid_recipient' };

  const body = new URLSearchParams({
    From: from,
    To: payload.phone,
    Body: `Reminder: ${payload.propertyTitle} visit for ${payload.visitorName} at ${new Date(payload.scheduledAt).toLocaleString()}${payload.meetingLink ? ` ${payload.meetingLink}` : ''}`,
  });

  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    return response.ok ? { sent: true } : { sent: false, reason: 'provider_error' };
  } catch {
    return { sent: false, reason: 'provider_error' };
  }
}
