import { number } from '../draw-utils';

export function progressRatio(value: unknown, minValue: unknown, maxValue: unknown): number {
    const min = number(minValue, 0);
    const max = number(maxValue, 100);
    const current = Math.max(min, Math.min(max, number(value, min)));
    return max > min ? (current - min) / (max - min) : 0;
}

export function circleProgressGeometry(props: {
    width?: unknown;
    height?: unknown;
    strokeWidth?: unknown;
    borderRadius?: unknown;
}) {
    for (const [name, value] of [
        ['width', props.width],
        ['height', props.height],
    ] as const) {
        if (
            value !== undefined &&
            (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
        )
            throw new RangeError(`Progress ${name} must be a non-negative finite number.`);
    }
    if (
        props.strokeWidth !== undefined &&
        (typeof props.strokeWidth !== 'number' ||
            !Number.isFinite(props.strokeWidth) ||
            props.strokeWidth <= 0)
    )
        throw new RangeError('Progress strokeWidth must be a positive finite number.');
    const width = number(props.width, number(props.height, 120));
    const height = number(props.height, width);
    const diameter = Math.min(width, height);
    const strokeWidth = Math.min(
        diameter / 2,
        number(props.strokeWidth, Math.max(2, diameter * 0.08)),
    );
    return {
        width,
        height,
        diameter,
        x: (width - diameter) / 2,
        y: (height - diameter) / 2,
        strokeWidth,
        capRadius: Math.max(
            0,
            Math.min(number(props.borderRadius, strokeWidth / 2), strokeWidth / 2),
        ),
        fontSize: Math.max(10, diameter * 0.16),
    };
}
