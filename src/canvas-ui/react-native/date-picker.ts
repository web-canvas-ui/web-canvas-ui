import { validDate } from '../components/DatePicker/logic';

export interface CalendarMonth {
    year: number;
    month: number;
}

export function calendarMonth(value: string, today = new Date()): CalendarMonth {
    if (validDate(value)) {
        return { year: Number(value.slice(0, 4)), month: Number(value.slice(5, 7)) };
    }
    return { year: today.getFullYear(), month: today.getMonth() + 1 };
}

export function moveCalendarMonth(month: CalendarMonth, direction: -1 | 1): CalendarMonth {
    const index = (month.year - 1) * 12 + month.month - 1 + direction;
    if (index < 0 || index >= 9999 * 12) return month;
    return { year: Math.floor(index / 12) + 1, month: (index % 12) + 1 };
}

export function calendarDays(month: CalendarMonth): (string | null)[] {
    const first = new Date(0);
    first.setUTCHours(0, 0, 0, 0);
    first.setUTCFullYear(month.year, month.month - 1, 1);
    const offset = first.getUTCDay();
    const next = new Date(first);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const count = Math.round((next.getTime() - first.getTime()) / 86400000);
    const prefix = `${String(month.year).padStart(4, '0')}-${String(month.month).padStart(2, '0')}`;
    return Array.from({ length: 42 }, (_, index) => {
        const day = index - offset + 1;
        return day < 1 || day > count ? null : `${prefix}-${String(day).padStart(2, '0')}`;
    });
}

export function dateInBounds(value: string, min?: string, max?: string): boolean {
    return (!min || value >= min) && (!max || value <= max);
}
