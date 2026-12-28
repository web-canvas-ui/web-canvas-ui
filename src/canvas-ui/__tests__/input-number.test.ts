import React from 'react';
import { h } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../engine';
import { createFormController } from '../components/Form/controller';
import { stepNumber } from '../components/InputNumber';
import { InputNumber, compileChildren } from '../react/components';
import { InputNumber as VueInputNumber } from '../vue/components';
import { compileVueChildren } from '../vue/compile';
import type {
    AccessibilitySnapshot,
    CanvasPointerEvent,
    InputEvents,
    InputLayout,
    TextControlProps,
    VNode,
    WebInputBridge,
} from '../types';

function node(
    type: VNode['type'],
    props: Record<string, unknown> = {},
    children: VNode[] = [],
): VNode {
    return { type, key: null, props, children };
}

function setup(
    accessibility = true,
    requiresFunctionalControls = false,
    requiresNumberStepperControls = false,
) {
    const mounted = new Map<string, InputEvents>();
    let latest: TextControlProps | undefined;
    let inputLayout: InputLayout | undefined;
    let snapshot: AccessibilitySnapshot = { controls: [], order: [] };
    const bridge: WebInputBridge = {
        requiresFunctionalControls,
        requiresNumberStepperControls,
        mount: (id, props, layout, events) => {
            mounted.set(id, events);
            latest = props;
            inputLayout = layout;
            return () => {
                mounted.delete(id);
            };
        },
        update: (_id, props, layout) => {
            latest = props;
            inputLayout = layout;
        },
        pickFiles: vi.fn(),
        setOverlayVisible: vi.fn(),
        syncAccessibility: (next) => {
            snapshot = next;
        },
        destroy: vi.fn(),
    };
    const canvas = {
        width: 400,
        height: 300,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }),
        setPointerCapture: vi.fn(),
        releasePointerCapture: vi.fn(),
        hasPointerCapture: () => false,
    } as unknown as HTMLCanvasElement;
    const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
    engine.setAccessibilityEnabled(accessibility);
    const events = () => {
        const event = [...mounted.values()][0];
        if (!event) throw new Error('Input is not mounted.');
        return event;
    };
    const pointer = (x: number, y: number): CanvasPointerEvent => ({
        currentTarget: canvas,
        clientX: x,
        clientY: y,
        pointerId: 1,
        preventDefault: vi.fn(),
    });
    const click = (x: number, y: number) => {
        const event = pointer(x, y);
        engine.pointerDown(event);
        engine.pointerUp(event);
    };
    return {
        engine,
        events,
        click,
        latest: () => latest,
        layout: () => inputLayout,
        snapshot: () => snapshot,
    };
}

describe('InputNumber', () => {
    it('compiles React and Vue and validates numeric configuration', () => {
        expect(compileChildren(React.createElement(InputNumber, { value: null }))[0].type).toBe(
            'inputNumber',
        );
        expect(
            compileVueChildren(h(VueInputNumber, { defaultValue: 1 }))[0].props.defaultValue,
        ).toBe(1);
        const { engine } = setup();
        for (const props of [{ step: 0 }, { min: 2, max: 1 }, { value: NaN }, { width: 24 }]) {
            expect(() => engine.update([node('inputNumber', props)])).toThrow('InputNumber');
        }
        engine.destroy();
    });

    it('edits intermediate drafts, reports null, and clamps only on blur', () => {
        const { engine, events, latest } = setup();
        const onChange = vi.fn();
        const onBlur = vi.fn();
        engine.update([
            node('inputNumber', { defaultValue: 1, min: 0, max: 10, onChange, onBlur }),
        ]);
        events().focus();
        events().input('-', 1);
        expect(onChange).not.toHaveBeenCalled();
        expect(latest()?.value).toBe('-');
        events().input('12.', 3);
        expect(onChange).toHaveBeenLastCalledWith(12);
        expect(latest()?.value).toBe('12.');
        events().blur();
        expect(onChange).toHaveBeenLastCalledWith(10);
        expect(latest()?.value).toBe('10');
        expect(onBlur).toHaveBeenCalledOnce();
        events().input('', 0);
        expect(onChange).toHaveBeenLastCalledWith(null);
        engine.update([node('inputNumber', { defaultValue: 1, min: 0, max: 10, onChange })]);
        expect(latest()?.value).toBe('');
        events().input('invalid', 7);
        events().blur();
        expect(latest()?.value).toBe('');
        engine.update([]);
        engine.update([node('inputNumber', { defaultValue: 1 })]);
        expect(latest()?.value).toBe('1');
        engine.destroy();
    });

    it('steps decimals with buttons and arrow keys, enforces bounds and respects readOnly', () => {
        const { engine, events, snapshot, layout } = setup();
        const onChange = vi.fn();
        engine.update([
            node('inputNumber', {
                defaultValue: 0.1,
                min: 0,
                max: 0.3,
                step: 0.1,
                width: 160,
                ariaLabel: 'Quantity',
                onChange,
            }),
        ]);
        expect(layout()?.width).toBe(136);
        expect(
            snapshot()
                .controls.filter((control) => control.label.includes('Quantity'))
                .map((control) => control.pressedFeedback),
        ).toEqual([true, true]);
        snapshot()
            .controls.find((c) => c.label === 'Increase Quantity')
            ?.activate?.();
        expect(onChange).toHaveBeenLastCalledWith(0.2);
        events().keyDown?.('ArrowUp');
        expect(onChange).toHaveBeenLastCalledWith(0.3);
        expect(snapshot().controls.find((c) => c.label === 'Increase Quantity')?.disabled).toBe(
            true,
        );
        events().keyDown?.('ArrowDown');
        expect(onChange).toHaveBeenLastCalledWith(0.2);
        engine.update([node('inputNumber', { defaultValue: 0.1, readOnly: true, onChange })]);
        events().input('5', 1);
        events().keyDown?.('ArrowUp');
        expect(onChange).toHaveBeenCalledTimes(3);
        expect(snapshot().controls.every((c) => c.disabled)).toBe(true);
        expect(stepNumber(0, 1e-120, 1)).toBe(1e-120);
        expect(stepNumber(1e308, 1e308, 1, undefined, 1.5e308)).toBe(1.5e308);
        engine.destroy();
    });

    it.each([false, true])(
        'uses the same spinner controls with accessibility=%s',
        (accessibility) => {
            const { engine, snapshot } = setup(accessibility, false, true);
            const onChange = vi.fn();
            engine.update([
                node('inputNumber', {
                    x: 20,
                    y: 30,
                    width: 160,
                    defaultValue: 3,
                    step: 0.5,
                    min: 0,
                    max: 10,
                    onChange,
                }),
            ]);
            const buttons = snapshot().controls.filter((control) => control.pressedFeedback);
            expect(buttons).toHaveLength(2);
            expect(buttons.every((button) => button.pointerInteractive)).toBe(true);
            buttons[0].activate?.();
            expect(onChange).toHaveBeenLastCalledWith(3.5);
            buttons[1].activate?.();
            expect(onChange).toHaveBeenLastCalledWith(3);
            engine.setAccessibilityEnabled(!accessibility);
            expect(snapshot().controls.filter((control) => control.pressedFeedback)).toHaveLength(
                2,
            );
            engine.update([]);
            expect(snapshot().controls.filter((control) => control.pressedFeedback)).toHaveLength(
                0,
            );
            engine.destroy();
        },
    );

    it('keeps native functional stepper overlays pointer-interactive', () => {
        const { engine, snapshot } = setup(false, true);
        engine.update([node('inputNumber', { defaultValue: 1 })]);
        const buttons = snapshot().controls.filter((control) => control.pressedFeedback);
        expect(buttons).toHaveLength(2);
        expect(buttons.every((button) => button.pointerInteractive)).toBe(true);
        engine.destroy();
    });

    it('only keeps numeric stepper overlays when accessibility is disabled', () => {
        const { engine, snapshot } = setup(true, false, true);
        engine.update([
            node('button', { text: 'Other' }),
            node('inputNumber', { value: 3, max: 3 }),
        ]);
        expect(snapshot().controls.length).toBeGreaterThan(2);
        engine.setAccessibilityEnabled(false);
        expect(snapshot().controls).toHaveLength(2);
        expect(
            snapshot().controls.find((control) => control.label.startsWith('Increase'))?.disabled,
        ).toBe(true);
        engine.update([node('inputNumber', { value: 3, readOnly: true })]);
        expect(snapshot().controls.every((control) => control.disabled)).toBe(true);
        engine.update([]);
        expect(snapshot().controls).toHaveLength(0);
        engine.destroy();
    });

    it('preserves accepted controlled drafts and restores values on external changes', () => {
        const { engine, events, latest } = setup();
        let value: number | null = 1;
        const update = () => engine.update([node('inputNumber', { value, onChange })]);
        const onChange = (next: number | null) => {
            value = next;
            update();
        };
        update();
        events().focus();
        events().input('1.', 2);
        update();
        expect(latest()?.value).toBe('1.');
        expect(engine.scene.children[0].props.focused).toBe(true);
        events().input('1.5', 3);
        expect(latest()?.value).toBe('1.5');
        value = null;
        update();
        expect(latest()?.value).toBe('');
        engine.destroy();
    });

    it('reverts an unaccepted controlled edit on reconciliation and retains keyed state when reordered', () => {
        const { engine, events, latest } = setup();
        const onChange = vi.fn();
        const controlled = node('inputNumber', { value: 1, onChange });
        controlled.key = 'number';
        engine.update([controlled]);
        events().input('2', 1);
        expect(onChange).toHaveBeenLastCalledWith(2);
        engine.update([node('text', { text: 'Before' }), controlled]);
        expect(latest()?.value).toBe('1');
        const free = node('inputNumber', { defaultValue: 3 });
        free.key = 'number';
        engine.update([free]);
        events().input('4', 1);
        engine.update([node('text', { text: 'Before' }), free]);
        expect(latest()?.value).toBe('4');
        engine.destroy();
    });

    it('binds null to forms, validates required and resets and normalizes before blur validation', () => {
        const { engine, events, click, latest } = setup();
        const controller = createFormController();
        const submit = vi.fn();
        engine.update([
            node('form', { controller, onSubmit: submit }, [
                node('formItem', { name: 'quantity', rules: [{ required: true }] }, [
                    node('inputNumber', { min: 0, max: 10 }),
                ]),
                node('button', { y: 80, formAction: 'submit' }),
                node('button', { x: 140, y: 80, formAction: 'reset' }),
            ]),
        ]);
        expect(controller.getValues()).toEqual({ quantity: null });
        click(10, 90);
        expect(submit).toHaveBeenLastCalledWith(
            { quantity: null },
            { quantity: 'This field is required.' },
        );
        events().input('15', 2);
        expect(controller.getFieldValue('quantity')).toBe(15);
        events().blur();
        expect(controller.getFieldValue('quantity')).toBe(10);
        click(10, 90);
        expect(submit).toHaveBeenLastCalledWith({ quantity: 10 });
        click(150, 90);
        expect(controller.getFieldValue('quantity')).toBe(null);
        expect(latest()?.value).toBe('');
        controller.setFieldValue('quantity', 3);
        expect(latest()?.value).toBe('3');
        engine.destroy();
    });
});
