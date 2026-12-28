import { describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../../engine';
import { findHit, isWithinClip, localPoint } from '../hit-test';
import type { EngineCore } from '../state';
import type { InputLayout, TextControlProps, VNode, WebInputBridge } from '../../types';

function node(
    type: VNode['type'],
    props: Record<string, unknown> = {},
    children: VNode[] = [],
    key: string | null = null,
): VNode {
    return { type, key, props, children };
}

describe('dialog text input overlays', () => {
    it('hides the default title and places content at the top of the panel', () => {
        const layouts = new Map<string, InputLayout>();
        const bridge: WebInputBridge = {
            mount: (_id, props, layout) => {
                layouts.set(props.placeholder ?? '', layout);
                return () => {};
            },
            update: (_id, props, layout) => layouts.set(props.placeholder ?? '', layout),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        };
        const canvas = {
            width: 800,
            height: 600,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
        } as unknown as HTMLCanvasElement;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);

        engine.update([
            node('dialog', { open: true }, [node('input', { placeholder: 'no-title' })]),
        ]);

        expect(layouts.get('no-title')?.transform[5]).toBe(188);
        engine.destroy();
    });

    it('extends the dialog content area when the footer is hidden', () => {
        const layouts = new Map<string, InputLayout>();
        const bridge: WebInputBridge = {
            mount: (_id, props, layout) => {
                layouts.set(props.placeholder ?? '', layout);
                return () => {};
            },
            update: (_id, props, layout) => layouts.set(props.placeholder ?? '', layout),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        };
        const canvas = {
            width: 800,
            height: 600,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
        } as unknown as HTMLCanvasElement;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);

        engine.update([
            node('dialog', { open: true, footer: null }, [
                node('input', { placeholder: 'footer-free', y: 140 }),
            ]),
        ]);

        expect(layouts.get('footer-free')?.visible).toBe(true);
        expect(layouts.get('footer-free')?.clipPath).toBeUndefined();
        engine.destroy();
    });

    it('shows only the top dialog inputs, clips them to its body, and restores background inputs', () => {
        const layouts = new Map<string, InputLayout>();
        const save = (_id: string, props: TextControlProps, layout: InputLayout) => {
            layouts.set(props.placeholder ?? '', layout);
        };
        const bridge: WebInputBridge = {
            mount: (id, props, layout) => {
                save(id, props, layout);
                return () => {};
            },
            update: save,
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        };
        const canvas = {
            width: 800,
            height: 600,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
        } as unknown as HTMLCanvasElement;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
        const first = node(
            'dialog',
            { open: true },
            [
                node('input', { placeholder: 'inside' }),
                node('textarea', { placeholder: 'partial', y: 110 }),
                node('input', { placeholder: 'outside', y: 180 }),
            ],
            'first',
        );
        const second = node(
            'dialog',
            { open: true },
            [node('datePicker', { placeholder: 'top' })],
            'second',
        );
        const background = node('input', { placeholder: 'background' }, [], 'background');
        const group = node('group', { x: 100, y: 50 }, [first]);

        engine.update([background, group]);
        expect(layouts.get('background')?.visible).toBe(false);
        expect(layouts.get('inside')?.visible).toBe(true);
        expect(layouts.get('inside')?.transform.slice(4)).toEqual([214, 188]);
        const input = engine.scene.children[1].children[0].children[0];
        expect(
            localPoint(
                { scene: engine.scene, pixelRatio: 1 } as EngineCore,
                canvas,
                214,
                188,
                input,
            ),
        ).toEqual({ x: 0, y: 0 });
        expect(layouts.get('partial')?.clipPath).toContain('polygon');
        expect(layouts.get('outside')?.visible).toBe(false);

        engine.update([background, group, second]);
        expect(layouts.get('inside')?.visible).toBe(false);
        expect(layouts.get('top')?.visible).toBe(true);

        engine.update([background]);
        expect(layouts.get('background')?.visible).toBe(true);
    });

    it('matches rendered dialog boundaries for hit testing and ancestor grid clipping', () => {
        const bridge: WebInputBridge = {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        };
        const canvas = {
            width: 800,
            height: 600,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
        } as unknown as HTMLCanvasElement;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
        const core = { scene: engine.scene, pixelRatio: 1 } as EngineCore;
        const dialog = node('dialog', { open: true }, [
            node('button', { text: 'Visible' }),
            node('dialog', { open: true }, [node('button', { text: 'Nested' })]),
        ]);
        engine.update([
            node('grid', { width: 100, height: 100, columns: 1, cellHeight: 100 }, [dialog]),
        ]);
        const button = engine.scene.children[0].children[0].children[0];
        expect(isWithinClip(core, canvas, 220, 200, button)).toBe(true);
        expect(findHit(core, canvas, 220, 200)?.node).toBe(button);

        engine.update([node('dialog', { open: false }, [node('button', { text: 'Hidden' })])]);
        expect(findHit(core, canvas, 220, 200)).toBeNull();
    });
});
