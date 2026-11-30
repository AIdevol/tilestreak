/**
 * Clean utilities for date operations without external dependencies.
 */

export function formatToISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISODate(): string {
  return formatToISODate(new Date());
}

export function parseISODate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * Returns formatted header date e.g. "Saturday, 24 October"
 */
export function formatDisplayHeaderDate(date: Date = new Date()): string {
  const dayName = DAY_NAMES[date.getDay()];
  const dayNumber = date.getDate();
  const monthName = MONTH_NAMES[date.getMonth()];
  return `${dayName}, ${dayNumber} ${monthName}`;
}

/**
 * Normalizes day of week to Monday=0 ... Sunday=6
 */
export function getMondayFirstDayOfWeek(date: Date): number {
  const day = date.getDay(); // 0 is Sunday, 1 is Monday
  return (day + 6) % 7;
}

/**
 * Gets the start of the week (Monday at 00:00:00)
 */
export function getStartOfWeekMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Parses time string like "7:30", "09:00", "7:30:45 PM", "14:00:30" into 24h { hours, minutes, seconds }
 */
export function parseTimeString(
  timeStr?: string,
  explicitAmPm?: 'AM' | 'PM',
  explicitSeconds?: number
): { hours: number; minutes: number; seconds: number } | null {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const trimmed = timeStr.trim();
  if (!trimmed) return null;

  let ampm = explicitAmPm;
  const upper = trimmed.toUpperCase();
  if (upper.includes('AM')) {
    ampm = 'AM';
  } else if (upper.includes('PM')) {
    ampm = 'PM';
  }

  const clean = trimmed.replace(/[^\d:]/g, '');
  const parts = clean.split(':');
  if (!parts[0]) return null;

  let hours = parseInt(parts[0], 10);
  const minutes = parts[1] ? parseInt(parts[1], 10) : 0;
  const seconds =
    explicitSeconds !== undefined
      ? explicitSeconds
      : parts[2]
      ? parseInt(parts[2], 10)
      : 0;

  if (isNaN(hours) || isNaN(minutes)) return null;

  if (ampm === 'PM' && hours < 12) {
    hours += 12;
  } else if (ampm === 'AM' && hours === 12) {
    hours = 0;
  }

  return { hours, minutes, seconds: isNaN(seconds) ? 0 : seconds };
}
