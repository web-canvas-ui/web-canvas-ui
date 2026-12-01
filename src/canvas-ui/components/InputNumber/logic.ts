export function validateInputNumber(props: Record<string, unknown>): void {
    for (const key of ['min', 'max', 'step', 'value', 'defaultValue'] as const) {
        const value = props[key];
        if (value === undefined || ((key === 'value' || key === 'defaultValue') && value === null))
            continue;
        if (typeof value !== 'number' || !Number.isFinite(value))
            throw new RangeError(
                `InputNumber ${key} must be a finite number${key === 'value' || key === 'defaultValue' ? ' or null' : ''}.`,
            );
        if (key === 'step' && value <= 0)
            throw new RangeError('InputNumber step must be positive.');
    }
    if (typeof props.min === 'number' && typeof props.max === 'number' && props.min > props.max)
        throw new RangeError('InputNumber min must not exceed max.');
    if (
        props.width !== undefined &&
        (typeof props.width !== 'number' || !Number.isFinite(props.width) || props.width <= 24)
    )
        throw new RangeError('InputNumber width must be a finite number greater than 24.');
}

export function parseNumberDraft(value: string): number | null | undefined {
    if (value === '') return null;
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
}

export function clampNumber(value: number, min?: number, max?: number): number {
    return Math.max(min ?? -Infinity, Math.min(max ?? Infinity, value));
}

export function stepNumber(
    value: number | null,
    step: number,
    direction: 1 | -1,
    min?: number,
    max?: number,
): number {
    const base = value ?? clampNumber(0, min, max);
    const result = base + step * direction;
    if (!Number.isFinite(result)) {
        const bound = direction === 1 ? max : min;
        return bound ?? clampNumber(base, min, max);
    }
    const decimals = (n: number) => {
        const [coefficient, exponent] = n.toString().toLowerCase().split('e');
        return Math.max(0, (coefficient.split('.')[1]?.length ?? 0) - Number(exponent ?? 0));
    };
    const precision = Math.max(decimals(base), decimals(step));
    const rounded =
        precision <= 100 ? Number(result.toFixed(precision)) : Number(result.toPrecision(15));
    return clampNumber(rounded, min, max);
}
