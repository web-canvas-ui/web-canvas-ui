import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { h } from 'vue';
import { CanvasEngine } from '../../engine';
import { Alert, compileChildren } from '../../react/components';
import { Alert as VueAlert } from '../../vue/components';
import { compileVueChildren } from '../../vue/compile';
import type { AccessibilitySnapshot, CanvasPointerEvent, VNode, WebInputBridge } from '../../types';

function node(
    type: VNode['type'],
    props: Record<string, unknown> = {},
    children: VNode[] = [],
    key: string | null = null,
): VNode {
    return { type, key, props, children };
}

function setup() {
    let snapshot: AccessibilitySnapshot = { controls: [], order: [] };
    const bridge: WebInputBridge = {
        mount: () => () => {},
        update: () => {},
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
    engine.setAccessibilityEnabled(true);
    const pointer = (x: number, y: number): CanvasPointerEvent => ({
        currentTarget: canvas,
        clientX: x,
        clientY: y,
        pointerId: 1,
        pointerType: 'mouse',
        preventDefault: vi.fn(),
    });
    const click = (x: number, y: number) => {
        engine.pointerDown(pointer(x, y));
        engine.pointerUp(pointer(x, y));
    };
    const wheel = (deltaY: number) =>
        engine.wheel({
            currentTarget: canvas,
            clientX: 10,
            clientY: 10,
            deltaY,
            preventDefault: vi.fn(),
        });
    return { engine, click, wheel, snapshot: () => snapshot };
}

describe('Alert', () => {
    it('compiles React and Vue props and exposes accessible status and close action', () => {
        expect(
            compileChildren(React.createElement(Alert, { title: 'Saved', closable: true }))[0].type,
        ).toBe('alert');
        const vue = compileVueChildren(h(VueAlert, { title: 'Saved', 'close-label': 'Dismiss' }));
        expect(vue[0].props.closeLabel).toBe('Dismiss');
        const { engine, snapshot } = setup();
        const onClose = vi.fn();
        engine.update([
            node('alert', {
                title: 'Error',
                description: 'Try again',
                type: 'error',
                closable: true,
                closeLabel: 'Dismiss',
                onClose,
            }),
        ]);
        expect(snapshot().alerts).toMatchObject([{ text: 'Error. Try again', assertive: true }]);
        const close = snapshot().controls.find((control) => control.label === 'Dismiss');
        expect(close?.kind).toBe('button');
        close?.activate?.();
        expect(onClose).toHaveBeenCalledOnce();
        expect(snapshot().alerts).toEqual([]);
        expect(snapshot().controls).toEqual([]);
        engine.destroy();
    });

    it('closes only from the close region, stays closed across updates, and resets on remount', () => {
        const { engine, click } = setup();
        const onClose = vi.fn();
        const alert = node(
            'alert',
            { x: 10, y: 20, width: 200, title: 'Saved', closable: true, onClose },
            [],
            'message',
        );
        engine.update([alert]);
        click(30, 30);
        expect(onClose).not.toHaveBeenCalled();
        click(200, 30);
        expect(onClose).toHaveBeenCalledOnce();
        expect(engine.scene.children[0].props.visible).toBe(false);
        engine.update([node('text', { text: 'before' }), alert]);
        expect(engine.scene.children[1].props.visible).toBe(false);
        engine.update([]);
        engine.update([alert]);
        expect(engine.scene.children[0].props.visible).not.toBe(false);
        engine.destroy();
    });

    it('preserves dismissal when virtual grid items leave and re-enter the viewport', () => {
        const { engine, click, wheel } = setup();
        const items = Array.from({ length: 10 }, (_, index) =>
            node(
                'alert',
                { width: 200, title: `Item ${index}`, closable: true },
                [],
                String(index),
            ),
        );
        const tree = [
            node(
                'grid',
                { width: 200, height: 80, columns: 1, cellHeight: 100, virtual: true },
                items,
            ),
        ];
        engine.update(tree);
        click(190, 10);
        expect(engine.scene.children[0].children[0].props.visible).toBe(false);
        wheel(700);
        expect(
            engine.scene.children[0].children.some((child) => child.props.title === 'Item 0'),
        ).toBe(false);
        engine.update(tree);
        wheel(-700);
        expect(
            engine.scene.children[0].children.find((child) => child.props.title === 'Item 0')?.props
                .visible,
        ).toBe(false);
        engine.destroy();
    });

    it('recomputes stack layout after an alert is dismissed', () => {
        const { engine, click } = setup();
        engine.update([
            node('stack', { direction: 'vertical', gap: 10 }, [
                node('alert', { width: 200, title: 'Saved', closable: true }),
                node('button', { text: 'Next', width: 100 }),
            ]),
        ]);
        const stack = engine.scene.children[0];
        expect(stack.children[1].props.y).toBe(54);
        click(190, 10);
        expect(stack.children[0].props.visible).toBe(false);
        expect(stack.children[1].props.y).toBe(0);
        engine.destroy();
    });

    it('rejects invalid alert configuration', () => {
        const { engine } = setup();
        expect(() => engine.update([node('alert', { title: 'Invalid', type: 'unknown' })])).toThrow(
            'Alert type',
        );
        expect(() => engine.update([node('alert', { title: 'Invalid', width: 0 })])).toThrow(
            'Alert width',
        );
        engine.destroy();
    });
});
