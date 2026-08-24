import { SchedulingCalendar } from '@/components/admin/SchedulingCalendar';
import { getGoogleCalendarConfiguration } from '@/lib/google-calendar';

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <SchedulingCalendar googleCalendarAvailable={getGoogleCalendarConfiguration().configured} />
    </div>
  );
}
