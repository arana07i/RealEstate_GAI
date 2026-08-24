import { NextResponse, type NextRequest } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth/authorize';
import { createClient } from '@/lib/supabase/server';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    const body = await request.json();
    if (!body.listing_id || typeof body.listing_id !== 'string') {
      return NextResponse.json({ error: 'Listing ID is required' }, { status: 400 });
    }
    const supabase = await createClient();
    const { data: listing } = await supabase.from('listings').select('id').eq('id', body.listing_id).eq('status', 'active').eq('draft', false).maybeSingle();
    if (!listing) return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    const { data: savedProperty, error } = await supabase.from('saved_properties').insert({ user_id: user.id, listing_id: body.listing_id }).select().single();
    if (error) {
      if (error.code === '23505') return NextResponse.json({ error: 'Property already saved' }, { status: 409 });
      logger.error('Failed to save property', { error: error.message });
      return NextResponse.json({ error: 'Failed to save property' }, { status: 500 });
    }
    return NextResponse.json({ property: savedProperty }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === 'UnauthorizedError') return NextResponse.json({ error: error.message }, { status: 401 });
    logger.error('Failed to save property', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);
    const body = await request.json();
    if (!body.listing_id || typeof body.listing_id !== 'string') return NextResponse.json({ error: 'Listing ID is required' }, { status: 400 });
    const supabase = await createClient();
    const { error } = await supabase.from('saved_properties').delete().eq('user_id', user.id).eq('listing_id', body.listing_id);
    if (error) {
      logger.error('Failed to remove saved property', { error: error.message });
      return NextResponse.json({ error: 'Failed to remove saved property' }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.name === 'UnauthorizedError') return NextResponse.json({ error: error.message }, { status: 401 });
    logger.error('Failed to remove saved property', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);

    const supabase = await createClient();

    const { data: savedProperties, error } = await supabase
      .from('saved_properties')
      .select(`
        *,
        listing: listings (
          id,
          title,
          location,
          price,
          image_urls,
          status
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      logger.error('Failed to fetch saved properties', { error: error.message });
      return NextResponse.json({ error: 'Failed to fetch saved properties' }, { status: 500 });
    }

    return NextResponse.json({ properties: savedProperties || [] });
  } catch (error) {
    if (error instanceof Error && (error.name === 'ForbiddenError' || error.name === 'UnauthorizedError')) {
      return NextResponse.json({ error: error.message }, { status: error.name === 'ForbiddenError' ? 403 : 401 });
    }
    logger.error('Failed to fetch saved properties', { error: (error as Error).message });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
