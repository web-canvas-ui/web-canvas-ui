import type { TransformProps, VNode } from '../../types';
import type { ButtonProps } from '../Button';
import { clampNumber, stepNumber } from '../InputNumber/logic';
import { createComponent } from '../shared';

export interface CounterProps extends TransformProps {
    value?: number;
    defaultValue?: number;
    min?: number;
    max?: number;
    step?: number;
    borderRadius?: number;
    fontSize?: number;
    color?: string;
    disabled?: boolean;
    onChange?: (value: number) => void;
}

export const Counter = createComponent<CounterProps>('counter');
const COUNTER_BUTTON_WIDTH = 28;
const COUNTER_BUTTON_HEIGHT = 28;
const COUNTER_VALUE_WIDTH = 48;

export function validateCounterProps(
    props: Record<string, unknown>,
): asserts props is Record<string, unknown> & CounterProps {
    for (const key of [
        'value',
        'defaultValue',
        'min',
        'max',
        'step',
        'borderRadius',
        'fontSize',
    ] as const) {
        const value = props[key];
        if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value))) {
            throw new RangeError(`Counter ${key} must be a finite number.`);
        }
    }
    if (typeof props.borderRadius === 'number' && props.borderRadius < 0) {
        throw new RangeError('Counter borderRadius must not be negative.');
    }
    if (typeof props.fontSize === 'number' && props.fontSize <= 0) {
        throw new RangeError('Counter fontSize must be positive.');
    }
    if (typeof props.min === 'number' && typeof props.max === 'number' && props.min > props.max) {
        throw new RangeError('Counter min must not exceed max.');
    }
    if (typeof props.step === 'number' && props.step <= 0) {
        throw new RangeError('Counter step must be positive.');
    }
    if (props.disabled !== undefined && typeof props.disabled !== 'boolean') {
        throw new TypeError('Counter disabled must be a boolean.');
    }
    if (props.onChange !== undefined && typeof props.onChange !== 'function') {
        throw new TypeError('Counter onChange must be a function.');
    }
    if (props.color !== undefined && typeof props.color !== 'string') {
        throw new TypeError('Counter color must be a string.');
    }
}

export function counterSize(): { width: number; height: number } {
    return {
        width: COUNTER_BUTTON_WIDTH * 2 + COUNTER_VALUE_WIDTH,
        height: COUNTER_BUTTON_HEIGHT,
    };
}

export function createCounterChildren(
    props: CounterProps,
    value: number,
    onStep: (direction: 1 | -1) => void,
): VNode[] {
    const min = props.min;
    const max = props.max;
    const disabled = props.disabled === true;
    const width = COUNTER_BUTTON_WIDTH * 2 + COUNTER_VALUE_WIDTH;
    const button: Omit<ButtonProps, 'children'> = {
        width: COUNTER_BUTTON_WIDTH,
        height: COUNTER_BUTTON_HEIGHT,
        borderRadius: props.borderRadius ?? 6,
        fontSize: 16,
    };

    return [
        {
            type: 'button',
            key: 'decrease',
            props: {
                ...button,
                x: 0,
                text: '−',
                ariaLabel: 'Decrease value',
                _counterButton: true,
                disabled: disabled || (min !== undefined && value <= min),
                onClick: () => onStep(-1),
            },
            children: [],
        },
        {
            type: 'text',
            key: 'value',
            props: {
                x: COUNTER_BUTTON_WIDTH,
                y: 0,
                width: COUNTER_VALUE_WIDTH,
                height: COUNTER_BUTTON_HEIGHT,
                fontSize: props.fontSize ?? 16,
                text: String(value),
                textAlign: 'center',
                _counterValue: true,
                ...(props.color !== undefined ? { color: props.color } : {}),
            },
            children: [],
        },
        {
            type: 'button',
            key: 'increase',
            props: {
                ...button,
                x: width - COUNTER_BUTTON_WIDTH,
                text: '+',
                ariaLabel: 'Increase value',
                _counterButton: true,
                disabled: disabled || (max !== undefined && value >= max),
                onClick: () => onStep(1),
            },
            children: [],
        },
    ];
}

export function normalizedCounterValue(value: number, props: CounterProps): number {
    return clampNumber(value, props.min, props.max);
}

export { stepNumber };
