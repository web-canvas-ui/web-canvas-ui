export function validDate(value: string): boolean {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < 1 || month < 1 || month > 12) return false;
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return day >= 1 && day <= days[month - 1];
}

export function validateDateBounds(min: unknown, max: unknown): void {
    if (min !== undefined && (typeof min !== 'string' || !validDate(min)))
        throw new RangeError('DatePicker minDate must be a valid YYYY-MM-DD date.');
    if (max !== undefined && (typeof max !== 'string' || !validDate(max)))
        throw new RangeError('DatePicker maxDate must be a valid YYYY-MM-DD date.');
    if (typeof min === 'string' && typeof max === 'string' && min > max)
        throw new RangeError('DatePicker minDate must not be after maxDate.');
}
