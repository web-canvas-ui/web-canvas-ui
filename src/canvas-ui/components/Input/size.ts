import { number } from '../draw-utils';

export function inputClearBounds(width: number): { x: number; width: number } {
    const right = Math.max(0, width - 4);
    const x = Math.max(0, right - 24);
    return { x, width: right - x };
}

export function textInputHeight(
    props: { fontSize?: unknown; padding?: unknown; rows?: unknown },
    multiline: boolean,
): number {
    const fontSize = number(props.fontSize, 14);
    const padding = number(props.padding, 8);
    if (props.fontSize !== undefined && (fontSize !== props.fontSize || fontSize <= 0)) {
        throw new RangeError('Input fontSize must be a positive finite number.');
    }
    if (props.padding !== undefined && (padding !== props.padding || padding < 0)) {
        throw new RangeError('Input padding must be a non-negative finite number.');
    }
    const rows = multiline ? (props.rows === undefined ? 3 : props.rows) : 1;
    if (typeof rows !== 'number' || !Number.isInteger(rows) || rows < 1) {
        throw new RangeError('Textarea rows must be a positive integer.');
    }
    return fontSize * 1.35 * rows + padding * 2;
}
