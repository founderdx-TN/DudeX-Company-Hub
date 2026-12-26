import { BillingFrequency } from '../types';

/**
 * Returns whether a given year is a leap year.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the number of days in a given year and month (1-indexed: 1 = Jan, 12 = Dec).
 */
export function getDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if ([4, 6, 9, 11].includes(month)) {
    return 30;
  }
  return 31;
}

/**
 * Formats a Date object as YYYY-MM-DD in Asia/Kolkata timezone.
 */
export function formatDateInKolkata(date: Date): string {
  // Asia/Kolkata is UTC+05:30
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

/**
 * Returns today's date formatted as YYYY-MM-DD in Asia/Kolkata.
 */
export function getTodayKolkata(): string {
  return formatDateInKolkata(new Date());
}

/**
 * Calculates the next renewal date while preserving the intended renewal day.
 * Handles Feb (28/29), 30-day months, and restores intended day (e.g. 31) when available.
 */
export function calculateNextRenewalDate(
  currentDateStr: string,
  intendedDay: number,
  frequency: BillingFrequency
): string {
  if (frequency === 'One-Time') return currentDateStr;

  const parts = currentDateStr.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];

  // Weekly renewal: add exactly 7 calendar days.
  if (frequency === 'Weekly') {
    const date = new Date(Date.UTC(year, month - 1, day + 7));

    return [
      date.getUTCFullYear(),
      String(date.getUTCMonth() + 1).padStart(2, '0'),
      String(date.getUTCDate()).padStart(2, '0'),
    ].join('-');
  }

  let monthsToAdd = 1;

  switch (frequency) {
    case 'Monthly':
      monthsToAdd = 1;
      break;
    case 'Quarterly':
      monthsToAdd = 3;
      break;
    case 'Half-Yearly':
      monthsToAdd = 6;
      break;
    case 'Yearly':
      monthsToAdd = 12;
      break;
    case 'Custom':
      monthsToAdd = 1;
      break;
    default:
      monthsToAdd = 1;
  }

  let targetMonth = month + monthsToAdd;
  let targetYear = year;

  while (targetMonth > 12) {
    targetMonth -= 12;
    targetYear += 1;
  }

  const maxDays = getDaysInMonth(targetYear, targetMonth);
  const finalDay = Math.min(intendedDay, maxDays);

  return `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(finalDay).padStart(2, '0')}`;
}

/**
 * Computes difference in calendar days between targetDate and referenceDate (defaults to today).
 * Positive: Days remaining in future.
 * Zero: Due today.
 * Negative: Overdue.
 */
export function getDaysRemaining(targetDateStr: string, referenceDateStr?: string): number {
  if (!targetDateStr) return 0;
  const ref = referenceDateStr ? new Date(`${referenceDateStr}T00:00:00+05:30`) : new Date();
  const target = new Date(`${targetDateStr}T00:00:00+05:30`);

  const diffMs = target.getTime() - ref.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Checks if a renewal triggers a notification based on advance reminder configuration.
 */
export function checkRenewalTrigger(
  renewalDateStr: string,
  advanceDays: number[] = [7, 3, 1, 0],
  referenceDateStr?: string
): {
  isTriggered: boolean;
  triggerType: 'due_today' | 'upcoming_1' | 'upcoming_3' | 'upcoming_7' | 'overdue' | null;
  daysRemaining: number;
  message: string;
} {
  const days = getDaysRemaining(renewalDateStr, referenceDateStr);

  if (days < 0) {
    return {
      isTriggered: true,
      triggerType: 'overdue',
      daysRemaining: days,
      message: `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}!`,
    };
  }

  if (days === 0 && advanceDays.includes(0)) {
    return {
      isTriggered: true,
      triggerType: 'due_today',
      daysRemaining: 0,
      message: 'Monthly subscription renewal is due today!',
    };
  }

  if (days === 1 && advanceDays.includes(1)) {
    return {
      isTriggered: true,
      triggerType: 'upcoming_1',
      daysRemaining: 1,
      message: 'Renewal due tomorrow (1 day remaining).',
    };
  }

  if (days <= 3 && days > 1 && advanceDays.includes(3)) {
    return {
      isTriggered: true,
      triggerType: 'upcoming_3',
      daysRemaining: days,
      message: `Renewal due in ${days} days.`,
    };
  }

  if (days <= 7 && days > 3 && advanceDays.includes(7)) {
    return {
      isTriggered: true,
      triggerType: 'upcoming_7',
      daysRemaining: days,
      message: `Renewal due in ${days} days (1 week advance alert).`,
    };
  }

  return {
    isTriggered: false,
    triggerType: null,
    daysRemaining: days,
    message: `${days} days remaining.`,
  };
}
