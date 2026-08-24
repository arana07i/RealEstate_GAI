import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { requireApiPermission } from '@/lib/auth/api';
import { logger } from '@/lib/logger';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authorization = await requireApiPermission(request, 'view_leads');
  if (authorization instanceof NextResponse) return authorization;
  const supabase = await createClient();
  const { id } = await context.params;
  const { data: lead } = await supabase.from('leads').select('id').eq('id', id).eq('agency_id', authorization.agency_id).maybeSingle();
  if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

  const { data: meetings, error } = await supabase
    .from('meetings')
    .select(`
      id,
      lead_id,
      agent_id,
      agent_name,
      title,
      description,
      location,
      scheduled_at,
      duration,
      status,
      reminder_sent
    `)
    .eq('lead_id', id)
    .order('scheduled_at', { ascending: false });

  if (error) {
    logger.error('Failed to fetch meetings', { error: error.message });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }

  return NextResponse.json({ meetings: meetings ?? [] });
}
