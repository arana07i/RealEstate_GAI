import type { UserWithRole } from '@/lib/types';

/**
 * Genuine visit-scheduling rules: availability windows, conflict detection and
 * tenant-scoped authorization. All functions are pure and unit-testable.
 */

export interface AvailabilityWindow {
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
}

export interface VisitSlot {
  scheduledAt: string; // ISO timestamp
  duration: number; // minutes
  propertyId?: string | null;
  agentId?: string | null;
}

export interface ExistingVisit extends VisitSlot {
  propertyId?: string | null;
  agentId?: string | null;
}

export interface VisitValidationResult {
  valid: boolean;
  errors: string[];
}

function parseTime(hhmm: string): { h: number; m: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return { h, m };
}

function minutesOfDay(hhmm: string): number | null {
  const t = parseTime(hhmm);
  if (!t) return null;
  return t.h * 60 + t.m;
}

function endOfSlot(slot: VisitSlot): Date {
  return new Date(new Date(slot.scheduledAt).getTime() + slot.duration * 60_000);
}

function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

/**
 * Check that a proposed visit falls within one of the agent's availability
 * windows for the correct day of the week, and that the whole visit fits
 * before the window's end.
 */
export function isWithinAvailability(slot: VisitSlot, windows: AvailabilityWindow[]): boolean {
  const start = new Date(slot.scheduledAt);
  if (Number.isNaN(start.getTime())) return false;

  const dayOfWeek = start.getUTCDay();
  const slotStartMinutes = start.getUTCHours() * 60 + start.getUTCMinutes();
  const slotEndMinutes = slotStartMinutes + slot.duration;

  for (const window of windows) {
    if (window.dayOfWeek !== dayOfWeek) continue;
    const winStart = minutesOfDay(window.startTime);
    const winEnd = minutesOfDay(window.endTime);
    if (winStart == null || winEnd == null) continue;
    if (slotStartMinutes >= winStart && slotEndMinutes <= winEnd) return true;
  }
  return false;
}

/**
 * Detect a scheduling conflict for an agent or property. A conflict exists when
 * the candidate overlaps in time with an existing visit that shares the same
 * agent or the same property.
 */
export function detectVisitConflict(candidate: VisitSlot, existing: ExistingVisit[]): ExistingVisit[] {
  const cStart = new Date(candidate.scheduledAt);
  const cEnd = endOfSlot(candidate);
  if (Number.isNaN(cStart.getTime()) || candidate.duration <= 0) return [];

  return existing.filter((visit) => {
    if (!visit.scheduledAt || !visit.duration) return false;
    const vStart = new Date(visit.scheduledAt);
    const vEnd = endOfSlot(visit);
    if (Number.isNaN(vStart.getTime())) return false;
    if (!rangesOverlap(cStart, cEnd, vStart, vEnd)) return false;

    const sameAgent = candidate.agentId && visit.agentId && candidate.agentId === visit.agentId;
    const sameProperty = candidate.propertyId && visit.propertyId && candidate.propertyId === visit.propertyId;
    return Boolean(sameAgent || sameProperty);
  });
}

/**
 * Full validation of a visit request: must be in the future, within an
 * availability window, of positive duration, and free of conflicts.
 */
export function validateVisitRequest(
  slot: VisitSlot,
  windows: AvailabilityWindow[],
  existing: ExistingVisit[],
): VisitValidationResult {
  const errors: string[] = [];

  if (!slot.scheduledAt || Number.isNaN(new Date(slot.scheduledAt).getTime())) {
    errors.push('A valid scheduled time is required.');
  } else if (new Date(slot.scheduledAt).getTime() <= Date.now()) {
    errors.push('Visits must be scheduled in the future.');
  }
  if (!slot.duration || slot.duration <= 0) {
    errors.push('Visit duration must be greater than zero.');
  }
  if (windows.length > 0 && !isWithinAvailability(slot, windows)) {
    errors.push('The requested time is outside the agent availability window.');
  }
  const conflicts = detectVisitConflict(slot, existing);
  if (conflicts.length > 0) {
    errors.push(`Conflicts with ${conflicts.length} existing visit(s) for the same agent or property.`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Server-side tenant check: a user may only schedule or manage visits for their
 * own agency unless they are a super admin.
 */
export function canManageVisitForAgency(user: UserWithRole, agencyId: string | null | undefined): boolean {
  if (user.role === 'super_admin') return true;
  if (!agencyId) return false;
  return user.agency_id === agencyId;
}
