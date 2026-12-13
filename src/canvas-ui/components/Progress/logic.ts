import { number } from '../draw-utils';

export function progressRatio(value: unknown, minValue: unknown, maxValue: unknown): number {
    const min = number(minValue, 0);
    const max = number(maxValue, 100);
    const current = Math.max(min, Math.min(max, number(value, min)));
    return max > min ? (current - min) / (max - min) : 0;
}
