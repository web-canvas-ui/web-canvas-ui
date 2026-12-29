import { afterEach, describe, expect, it, vi } from 'vitest';
import { drawButton } from '../components/Button';
import { drawText } from '../components/Text';
import { Counter, createCounterChildren, validateCounterProps } from '../components/Counter';
import { kindSymbol } from '../components/shared';
import { setWorkerThemeColors } from '../components/draw-utils';
import { prepare } from '../engine/layout';
import { controlSize } from '../engine/nodes';
import { EngineState } from '../engine/state';
import type { EngineCore } from '../engine/state';
import type { VNode } from '../types';
import { SceneNode } from '../scene';
import { expandNativeCounter, reconcileNativeCounter } from '../react-native/counter';
import { createNativeCanvasFrame, type NativeCanvasNode } from '../react-native/scene';
import { applyNativeTheme, nativePalette, nativeThemeFromClassName } from '../react-native/theme';

function node(nodes: VNode[], key: string): VNode {
    const result = nodes.find((item) => item.key === key);
    if (!result) throw new Error(`Missing ${key}`);
    return result;
}

afterEach(() => setWorkerThemeColors({}));

describe('Counter', () => {
    it('exposes a horizontal read-only control and clamps its actions to bounds', () => {
        const onStep = vi.fn();
        const children = createCounterChildren({ min: 0, max: 2 }, 1, onStep);

        expect(Counter[kindSymbol]).toBe('counter');
        expect(controlSize(new SceneNode('counter'))).toEqual({ width: 104, height: 28 });
        expect(children.map((child) => child.type)).toEqual(['button', 'text', 'button']);
        expect(node(children, 'value').props.text).toBe('1');
        expect(node(children, 'value').props).toMatchObject({
            _counterValue: true,
            fontSize: 16,
            y: 0,
        });
        expect(node(children, 'decrease').props).toMatchObject({
            width: 28,
            height: 28,
            borderRadius: 6,
            fontSize: 16,
        });
        expect(node(children, 'decrease').props.ariaLabel).toBe('Decrease value');
        expect(node(children, 'increase').props.ariaLabel).toBe('Increase value');
        expect(node(children, 'decrease').props._counterButton).toBe(true);
        expect(node(children, 'decrease').props.backgroundColor).toBeUndefined();
        expect(node(children, 'value').props.color).toBeUndefined();
        expect(node(createCounterChildren({ min: 0 }, 0, onStep), 'decrease').props.disabled).toBe(
            true,
        );
        expect(node(createCounterChildren({ max: 1 }, 1, onStep), 'increase').props.disabled).toBe(
            true,
        );

        let fontSize = 15;
        const renderedText: string[] = [];
        const context = {
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            fillText: vi.fn((text: string) => renderedText.push(text)),
            measureText: vi.fn((text: string) => ({
                width: text.length * fontSize * 0.7,
                actualBoundingBoxAscent: fontSize * 0.75,
                actualBoundingBoxDescent: fontSize * 0.25,
            })),
            get font() {
                return `${fontSize}px sans-serif`;
            },
            set font(value: string) {
                fontSize = Number.parseFloat(value);
            },
        } as unknown as CanvasRenderingContext2D;
        for (const key of ['decrease', 'increase']) {
            const buttonProps = node(children, key).props;
            drawButton(context, {
                text: String(buttonProps.text),
                width: Number(buttonProps.width),
                height: Number(buttonProps.height),
                fontSize: Number(buttonProps.fontSize),
                borderRadius: Number(buttonProps.borderRadius),
            });
        }
        expect(renderedText).toEqual(['−', '+']);

        const increase = node(children, 'increase').props.onClick;
        if (typeof increase !== 'function') throw new Error('Missing increase handler');
        increase();
        expect(onStep).toHaveBeenCalledWith(1);
    });

    it('validates numeric props and bound order', () => {
        expect(() => validateCounterProps({ min: 2, max: 1 })).toThrow(
            'Counter min must not exceed max.',
        );
        expect(() => validateCounterProps({ step: 0 })).toThrow('Counter step must be positive.');
        expect(() => validateCounterProps({ value: Number.NaN })).toThrow(
            'Counter value must be a finite number.',
        );
        expect(() => validateCounterProps({ borderRadius: -1 })).toThrow(
            'Counter borderRadius must not be negative.',
        );
        expect(() => validateCounterProps({ color: 12 })).toThrow(
            'Counter color must be a string.',
        );
        expect(() => validateCounterProps({ fontSize: 0 })).toThrow(
            'Counter fontSize must be positive.',
        );
    });

    it('sets a custom number color while leaving button colors theme-driven', () => {
        const children = createCounterChildren({ color: '#222222', fontSize: 22 }, 3, () => {});

        expect(node(children, 'decrease').props.backgroundColor).toBeUndefined();
        expect(node(children, 'increase').props.backgroundColor).toBeUndefined();
        expect(node(children, 'decrease').props.fontSize).toBe(16);
        expect(node(children, 'value').props).toMatchObject({ color: '#222222', fontSize: 22 });
    });

    it('draws the value in the current theme text color unless explicitly set', () => {
        const context = {
            canvas: {},
            fillStyle: '',
            measureText: () => ({ width: 10 }),
            fillText: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        const value = node(
            createCounterChildren({}, 3, () => {}),
            'value',
        ).props;

        setWorkerThemeColors({ '--canvas-ui-text-color': '#333333' });
        drawText(context, { ...value });
        expect(context.fillStyle).toBe('#333333');
        setWorkerThemeColors({ '--canvas-ui-text-color': '#eeeeee' });
        drawText(context, { ...value });
        expect(context.fillStyle).toBe('#eeeeee');
        drawText(context, {
            ...node(
                createCounterChildren({ color: '#123456' }, 3, () => {}),
                'value',
            ).props,
        });
        expect(context.fillStyle).toBe('#123456');
    });

    it('uses the native theme text color for the value while preserving explicit colors', () => {
        const items: NativeCanvasNode[] = [
            { type: 'counter', key: 'default', props: { value: 3 } },
            { type: 'counter', key: 'custom', props: { value: 4, color: '#123456' } },
        ];
        const expanded = expandNativeCounter(items, new Map(), () => {});

        for (const mode of ['light', 'dark'] as const) {
            const theme = { mode, color: 'green' as const };
            const frame = createNativeCanvasFrame(applyNativeTheme(expanded, theme), 300, 100);
            expect(frame.textLayers.find((layer) => layer.text === '3')?.color).toBe(
                nativePalette(theme)['--canvas-ui-text-color'],
            );
            expect(frame.textLayers.find((layer) => layer.text === '4')?.color).toBe('#123456');
        }
    });

    it('centers the number by its measured glyph bounds', () => {
        const fillText = vi.fn();
        const context = {
            font: '',
            textBaseline: 'top',
            textAlign: 'left',
            fillStyle: '',
            measureText: vi.fn(() => ({
                width: 10,
                actualBoundingBoxAscent: 12,
                actualBoundingBoxDescent: 4,
            })),
            fillText,
        } as unknown as CanvasRenderingContext2D;

        drawText(context, {
            text: '3',
            width: 48,
            height: 28,
            fontSize: 16,
            textAlign: 'center',
            _counterValue: true,
        });

        expect(context.textBaseline).toBe('alphabetic');
        expect(fillText).toHaveBeenCalledWith('3', 24, 18);
    });

    it('derives Button and Counter press feedback from their theme backgrounds', () => {
        setWorkerThemeColors({
            '--canvas-ui-button-background': '#111111',
            '--canvas-ui-button-color': '#eeeeee',
            '--canvas-ui-button-pressed-background': '#222222',
            '--canvas-ui-counter-button-background': '#abcdef',
            '--canvas-ui-counter-button-color': '#123456',
            '--canvas-ui-counter-button-pressed-background': '#765432',
        });
        const fills: CanvasRenderingContext2D['fillStyle'][] = [];
        const textColors: CanvasRenderingContext2D['fillStyle'][] = [];
        const context = {
            canvas: {},
            fillStyle: '',
            font: '',
            textBaseline: '',
            textAlign: '',
            beginPath: () => {},
            roundRect: () => {},
            fill: () => fills.push(context.fillStyle),
            stroke: () => {},
            fillText: () => textColors.push(context.fillStyle),
            measureText: (text: string) => ({
                width: text.length * 8,
                actualBoundingBoxAscent: 10,
                actualBoundingBoxDescent: 2,
            }),
        } as unknown as CanvasRenderingContext2D;

        drawButton(context, { _counterButton: true, text: '+' });
        drawButton(context, { text: 'Regular' });
        drawButton(context, { _counterButton: true, text: '+', pressed: true });
        drawButton(context, { text: 'Regular', pressed: true });
        drawButton(context, { text: 'Disabled', pressed: true, disabled: true });

        expect(fills).toEqual([
            '#abcdef',
            '#111111',
            '#abcdef',
            'rgba(0, 0, 0, 0.18)',
            '#111111',
            'rgba(0, 0, 0, 0.18)',
            '#111111',
        ]);
        expect(textColors).toEqual(['#123456', '#eeeeee', '#123456', '#eeeeee', '#eeeeee']);

        setWorkerThemeColors({
            '--canvas-ui-button-background': '#389e0d',
            '--canvas-ui-button-color': '#ffffff',
        });
        drawButton(context, { text: 'Regular', pressed: true });
        expect(fills.slice(-2)).toEqual(['#389e0d', 'rgba(0, 0, 0, 0.18)']);
    });

    it('keeps a custom button background when pressed', () => {
        setWorkerThemeColors({ '--canvas-ui-button-pressed-background': '#0000ff' });
        const fills: CanvasRenderingContext2D['fillStyle'][] = [];
        const context = {
            canvas: {},
            fillStyle: '',
            beginPath: () => {},
            roundRect: () => {},
            fill: () => fills.push(context.fillStyle),
            fillText: () => {},
            measureText: () => ({ width: 0 }),
        } as unknown as CanvasRenderingContext2D;

        drawButton(context, { backgroundColor: '#f00' });
        drawButton(context, { backgroundColor: '#f00', pressed: true });

        expect(fills).toEqual(['#f00', '#f00', 'rgba(0, 0, 0, 0.18)']);
    });

    it('applies corner radius while keeping compact dimensions and visible symbols', () => {
        const children = createCounterChildren({ borderRadius: 10 }, 3, () => {});
        expect(node(children, 'decrease').props).toMatchObject({
            width: 28,
            height: 28,
            borderRadius: 10,
            fontSize: 16,
        });
        expect(node(children, 'value').props).toMatchObject({
            x: 28,
            y: 0,
            _counterValue: true,
        });
        expect(node(children, 'increase').props.x).toBe(76);
        expect(controlSize(new SceneNode('counter'))).toEqual({ width: 104, height: 28 });

        let fontSize = 15;
        const renderedText: string[] = [];
        const context = {
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            fillText: vi.fn((text: string) => renderedText.push(text)),
            measureText: vi.fn((text: string) => ({
                width: text.length * fontSize * 0.7,
                actualBoundingBoxAscent: fontSize * 0.75,
                actualBoundingBoxDescent: fontSize * 0.25,
            })),
            get font() {
                return `${fontSize}px sans-serif`;
            },
            set font(value: string) {
                fontSize = Number.parseFloat(value);
            },
        } as unknown as CanvasRenderingContext2D;
        for (const key of ['decrease', 'increase']) {
            const buttonProps = node(children, key).props;
            drawButton(context, {
                text: String(buttonProps.text),
                width: Number(buttonProps.width),
                height: Number(buttonProps.height),
                fontSize: Number(buttonProps.fontSize),
                borderRadius: Number(buttonProps.borderRadius),
            });
        }
        expect(renderedText).toEqual(['−', '+']);
    });

    it('updates uncontrolled state and notifies the owner from generated buttons', () => {
        const state = new EngineState();
        const onChange = vi.fn();
        const core = {
            context: { canvas: { width: 400, height: 200 } },
            pixelRatio: 1,
            refreshVirtualGrids: vi.fn(),
        } as unknown as EngineCore;
        const tree: VNode[] = [
            {
                type: 'counter',
                key: 'quantity',
                props: { defaultValue: 1, min: 0, max: 2, onChange },
                children: [],
            },
        ];
        const prepared = prepare(core, state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        const increase = node(prepared[0].children, 'increase').props.onClick;
        if (typeof increase !== 'function') throw new Error('Missing increase handler');
        increase();

        expect(state.counterValues.get('root/kquantity')).toBe(2);
        expect(onChange).toHaveBeenCalledWith(2);
        expect(core.refreshVirtualGrids).toHaveBeenCalledOnce();
    });

    it('keeps controlled values with the owner and supports fractional steps', () => {
        const state = new EngineState();
        const onChange = vi.fn();
        const core = {
            context: { canvas: { width: 400, height: 200 } },
            pixelRatio: 1,
            refreshVirtualGrids: vi.fn(),
        } as unknown as EngineCore;
        const tree: VNode[] = [
            {
                type: 'counter',
                key: 'quantity',
                props: { value: 1, step: 0.1, onChange },
                children: [],
            },
        ];
        const prepared = prepare(core, state, tree, [1, 0, 0, 1, 0, 0], true, 'root', []);
        const increase = node(prepared[0].children, 'increase').props.onClick;
        if (typeof increase !== 'function') throw new Error('Missing increase handler');
        increase();

        expect(onChange).toHaveBeenCalledWith(1.1);
        expect(state.counterValues.size).toBe(0);
        expect(core.refreshVirtualGrids).not.toHaveBeenCalled();
    });

    it('expands to themed native buttons and preserves uncontrolled state', () => {
        const onChange = vi.fn();
        const nativeNode: NativeCanvasNode = {
            type: 'counter',
            key: 'quantity',
            props: {
                defaultValue: 1,
                min: 0,
                max: 2,
                color: '#222222',
                onChange,
            },
        };
        const current = reconcileNativeCounter([nativeNode], new Map());
        const update = vi.fn();
        const expanded = expandNativeCounter([nativeNode], current, update);
        const valueLayer = createNativeCanvasFrame(expanded, 200, 100).textLayers.find(
            (layer) => layer.text === '1',
        );
        expect(valueLayer).toMatchObject({
            y: 0,
            height: 28,
            centerVertically: true,
            textOffsetY: 0,
            fontSize: 16,
        });
        expect(
            expanded.find((item) => item.key === '["quantity","decrease"]')?.props.backgroundColor,
        ).toBeUndefined();
        expect(expanded.find((item) => item.key === '["quantity","value"]')?.props.color).toBe(
            '#222222',
        );
        const theme = nativeThemeFromClassName('theme-green');
        if (!theme) throw new Error('Failed to resolve theme class.');
        const themed = applyNativeTheme(expanded, theme);
        expect(
            themed.find((item) => item.key === '["quantity","decrease"]')?.props.backgroundColor,
        ).toBe(nativePalette(theme)['--canvas-ui-counter-button-background']);
        const regularButton = applyNativeTheme(
            [{ type: 'button', key: 'regular-button', props: {} }],
            theme,
        )[0];
        expect(regularButton.props.backgroundColor).toBe(
            nativePalette(theme)['--canvas-ui-button-background'],
        );
        expect(themed.find((item) => item.key === '["quantity","value"]')?.props.color).toBe(
            '#222222',
        );
        const increase = expanded.find((item) => item.key === '["quantity","increase"]')?.props
            .onClick;
        if (typeof increase !== 'function') throw new Error('Missing native increase handler');
        increase();

        expect(update).toHaveBeenCalledWith('quantity', { value: 2 });
        expect(onChange).toHaveBeenCalledWith(2);
    });
});
