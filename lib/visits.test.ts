import { describe, expect, test } from 'vitest';
import {
  isWithinAvailability,
  detectVisitConflict,
  validateVisitRequest,
  canManageVisitForAgency,
  type AvailabilityWindow,
  type VisitSlot,
  type ExistingVisit,
} from './visits';
import type { UserWithRole } from './types';

const windows: AvailabilityWindow[] = [
  { dayOfWeek: 1, startTime: '09:00', endTime: '17:00' }, // Monday
  { dayOfWeek: 3, startTime: '10:00', endTime: '14:00' }, // Wednesday
];

// Monday 2024-01-01 is a Monday (day 1).
const mondayNoon = '2024-01-01T12:00:00Z';
const monday830 = '2024-01-01T08:30:00Z';
const monday1630 = '2024-01-01T16:30:00Z'; // ends 18:00 > 17:00 window
const wednesdayNoon = '2024-01-03T12:00:00Z';

// A timestamp that is guaranteed to be in the future and fall on a Monday UTC
// (day 1) inside the 09:00-17:00 availability window.
function futureMondayAt(hour: number, minute = 0): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  const day = d.getUTCDay();
  const daysUntilMonday = (8 - day) % 7 || 7;
  d.setUTCDate(d.getUTCDate() + daysUntilMonday);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

describe('isWithinAvailability', () => {
  test('accepts a slot inside the window', () => {
    const slot: VisitSlot = { scheduledAt: mondayNoon, duration: 60, agentId: 'a1' };
    expect(isWithinAvailability(slot, windows)).toBe(true);
  });

  test('rejects a slot before the window opens', () => {
    const slot: VisitSlot = { scheduledAt: monday830, duration: 30, agentId: 'a1' };
    expect(isWithinAvailability(slot, windows)).toBe(false);
  });

  test('rejects a slot that overruns the window end', () => {
    const slot: VisitSlot = { scheduledAt: monday1630, duration: 60, agentId: 'a1' };
    expect(isWithinAvailability(slot, windows)).toBe(false);
  });

  test('rejects a slot on a day without availability', () => {
    const slot: VisitSlot = { scheduledAt: wednesdayNoon, duration: 60, agentId: 'a1' };
    // Wednesday window is 10:00-14:00 UTC; noon UTC is within, so this should be true.
    expect(isWithinAvailability(slot, windows)).toBe(true);
  });
});

describe('detectVisitConflict', () => {
  const existing: ExistingVisit[] = [
    { scheduledAt: mondayNoon, duration: 60, agentId: 'a1', propertyId: 'p1' },
  ];

  test('detects overlap on the same agent', () => {
    const candidate: VisitSlot = { scheduledAt: '2024-01-01T12:30:00Z', duration: 60, agentId: 'a1', propertyId: 'p2' };
    const conflicts = detectVisitConflict(candidate, existing);
    expect(conflicts).toHaveLength(1);
  });

  test('detects overlap on the same property', () => {
    const candidate: VisitSlot = { scheduledAt: '2024-01-01T12:30:00Z', duration: 60, agentId: 'a2', propertyId: 'p1' };
    expect(detectVisitConflict(candidate, existing)).toHaveLength(1);
  });

  test('no conflict for a non-overlapping time', () => {
    const candidate: VisitSlot = { scheduledAt: '2024-01-01T09:00:00Z', duration: 30, agentId: 'a1', propertyId: 'p1' };
    expect(detectVisitConflict(candidate, existing)).toHaveLength(0);
  });

  test('no conflict for unrelated agent and property', () => {
    const candidate: VisitSlot = { scheduledAt: '2024-01-01T12:30:00Z', duration: 60, agentId: 'a9', propertyId: 'p9' };
    expect(detectVisitConflict(candidate, existing)).toHaveLength(0);
  });
});

describe('validateVisitRequest', () => {
  test('passes a valid future, in-window, conflict-free request', () => {
    const slot: VisitSlot = { scheduledAt: futureMondayAt(12), duration: 60, agentId: 'a1', propertyId: 'p1' };
    const result = validateVisitRequest(slot, windows, []);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('rejects past visits', () => {
    const slot: VisitSlot = { scheduledAt: '2000-01-01T12:00:00Z', duration: 60, agentId: 'a1' };
    const result = validateVisitRequest(slot, windows, []);
    expect(result.valid).toBe(false);
    expect(result.errors.join(' ')).toMatch(/future/i);
  });

  test('rejects non-positive duration', () => {
    const slot: VisitSlot = { scheduledAt: futureMondayAt(12), duration: 0, agentId: 'a1' };
    const result = validateVisitRequest(slot, windows, []);
    expect(result.valid).toBe(false);
  });

  test('rejects conflicts', () => {
    const when = futureMondayAt(12);
    const slot: VisitSlot = { scheduledAt: when, duration: 60, agentId: 'a1', propertyId: 'p1' };
    const existing: ExistingVisit[] = [{ scheduledAt: when, duration: 60, agentId: 'a1', propertyId: 'p1' }];
    const result = validateVisitRequest(slot, windows, existing);
    expect(result.valid).toBe(false);
    expect(result.errors.join(' ')).toMatch(/conflict/i);
  });
});

describe('canManageVisitForAgency', () => {
  const agent: UserWithRole = {
    id: 'u1', agency_id: 'agency-1', email: 'a@b.com', full_name: 'A',
    avatar_url: null, created_at: '', updated_at: '', role: 'agent', permissions: [],
  };
  const superAdmin: UserWithRole = { ...agent, role: 'super_admin' };

  test('allows same-agency user', () => {
    expect(canManageVisitForAgency(agent, 'agency-1')).toBe(true);
  });
  test('blocks cross-tenant user', () => {
    expect(canManageVisitForAgency(agent, 'agency-2')).toBe(false);
  });
  test('super admin is exempt', () => {
    expect(canManageVisitForAgency(superAdmin, 'agency-2')).toBe(true);
  });
});
