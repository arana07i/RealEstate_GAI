import { NextResponse, type NextRequest } from 'next/server';
import { ForbiddenError, UnauthorizedError, requirePermission } from '@/lib/auth/authorize';
import type { UserWithRole } from '@/lib/types';
import { logger } from '@/lib/logger';

/** Convert authorization failures into consistent API responses. */
export async function requireApiPermission(
  request: NextRequest,
  permission: string,
): Promise<UserWithRole | NextResponse> {
  try {
    return await requirePermission(request, permission);
  } catch (error) {
    if (error instanceof ForbiddenError || error instanceof UnauthorizedError) {
      return NextResponse.json(
        { error: error.message },
        { status: error instanceof ForbiddenError ? 403 : 401 },
      );
    }

    logger.error('Authorization check failed', { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
