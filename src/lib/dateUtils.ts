import { DateFormatOption, DatePreset, RecurringFrequency } from '../types/finance';

export function toLocalDateInput(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toLocalDateTimeInput(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${toLocalDateInput(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDateDisplay(dateStr: string, format: DateFormatOption = 'DD/MM/YYYY'): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr.slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = pad(d.getDate());
  const month = pad(d.getMonth() + 1);
  const year = d.getFullYear();
  if (format === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  if (format === 'YYYY-MM-DD') return `${year}-${month}-${day}`;
  return `${day}/${month}/${year}`;
}

export function formatTimeDisplay(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function getFinancialMonthBounds(
  referenceDate: Date,
  startDay: number = 1,
  offsetMonths: number = 0,
): { start: Date; end: Date; label: string } {
  const clampedStartDay = Math.max(1, Math.min(28, startDay));
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const day = referenceDate.getDate();

  let cycleStartMonth = month;
  let cycleStartYear = year;

  if (day < clampedStartDay) {
    cycleStartMonth -= 1;
  }
  cycleStartMonth += offsetMonths;

  const start = new Date(cycleStartYear, cycleStartMonth, clampedStartDay, 0, 0, 0, 0);
  const nextCycleStart = new Date(
    start.getFullYear(),
    start.getMonth() + 1,
    clampedStartDay,
    0,
    0,
    0,
    0,
  );
  const end = new Date(nextCycleStart.getTime() - 1);

  const label = start.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  return { start, end, label };
}

export function getPresetDateBounds(
  preset: DatePreset,
  financialMonthStartDay: number = 1,
  customStart?: string,
  customEnd?: string,
): { startMs: number; endMs: number } {
  const now = new Date();

  if (preset === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { startMs: start.getTime(), endMs: end.getTime() };
  }

  if (preset === 'this_week') {
    // Week starting Sunday or Monday — standard 7-day rolling or Monday start
    const dayOfWeek = now.getDay(); // 0 = Sun
    const diffToMon = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMon, 0, 0, 0, 0);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
    return { startMs: start.getTime(), endMs: end.getTime() };
  }

  if (preset === 'this_month') {
    const { start, end } = getFinancialMonthBounds(now, financialMonthStartDay, 0);
    return { startMs: start.getTime(), endMs: end.getTime() };
  }

  if (preset === 'last_month') {
    const { start, end } = getFinancialMonthBounds(now, financialMonthStartDay, -1);
    return { startMs: start.getTime(), endMs: end.getTime() };
  }

  // custom
  const s = customStart ? new Date(`${customStart}T00:00:00`) : new Date(now.getFullYear(), now.getMonth(), 1);
  const e = customEnd ? new Date(`${customEnd}T23:59:59.999`) : now;
  return {
    startMs: Number.isNaN(s.getTime()) ? 0 : s.getTime(),
    endMs: Number.isNaN(e.getTime()) ? Date.now() : e.getTime(),
  };
}

export function advanceRecurringDate(dateStr: string, frequency: RecurringFrequency): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return toLocalDateInput(new Date());
  }
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (frequency === 'daily') {
    d.setDate(d.getDate() + 1);
  } else if (frequency === 'weekly') {
    d.setDate(d.getDate() + 7);
  } else if (frequency === 'monthly') {
    const targetDay = parts[2];
    d.setMonth(d.getMonth() + 1, 1);
    const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(targetDay, daysInMonth));
  } else if (frequency === 'yearly') {
    d.setFullYear(d.getFullYear() + 1);
  }
  return toLocalDateInput(d);
}
