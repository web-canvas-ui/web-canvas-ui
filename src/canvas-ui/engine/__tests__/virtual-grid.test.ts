import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { CanvasEngine } from '../../engine';
import { compileChildren, Grid } from '../../react/components';
import { prepare } from '../layout';
import { EngineState } from '../state';
import type { EngineCore } from '../state';
import type { VNode, WebInputBridge } from '../../types';

function item(index: number, keyed = true): VNode {
    return {
        type: 'gridItem',
        key: keyed ? String(index) : null,
        props: {},
        children: [
            {
                type: 'input',
                key: null,
                props: { defaultValue: String(index) },
                children: [],
            },
        ],
    };
}

describe('virtual grid scrolling', () => {
    it('updates the visible virtual window when scrollTop changes', () => {
        const canvas = {
            width: 100,
            height: 100,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
        } as HTMLCanvasElement;
        const bridge = {
            setOverlayVisible: () => {},
            destroy: () => {},
        } as unknown as WebInputBridge;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
        const grid: VNode = {
            type: 'grid',
            key: 'grid',
            props: {
                columns: 1,
                width: 100,
                height: 100,
                cellHeight: 20,
                virtual: true,
                scrollTop: 200,
            },
            children: Array.from({ length: 30 }, (_, i) => ({
                type: 'rect',
                key: String(i),
                props: { width: 20, height: 20 },
                children: [],
            })),
        };
        engine.update([grid]);
        expect(engine.scene.children[0].props._scrollTop).toBe(200);
        expect(
            engine.scene.children[0].children.some((child) => child.props._gridVirtualIndex === 10),
        ).toBe(true);
        engine.wheel({
            currentTarget: canvas,
            clientX: 50,
            clientY: 50,
            deltaY: 20,
            preventDefault: vi.fn(),
        });
        engine.update([grid]);
        expect(engine.scene.children[0].props._scrollTop).toBe(220);
        engine.update([{ ...grid, props: { ...grid.props, scrollTop: 9999 } }]);
        expect(engine.scene.children[0].props._scrollTop).toBe(500);
        engine.destroy();
    });

    it('uses the default cell height for virtual layout and scrolling overscan', () => {
        const canvas = {
            width: 100,
            height: 100,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
        } as HTMLCanvasElement;
        const bridge = {
            setOverlayVisible: () => {},
            destroy: () => {},
        } as unknown as WebInputBridge;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
        engine.update([
            {
                type: 'grid',
                key: 'grid',
                props: { columns: 1, width: 100, height: 100, virtual: true },
                children: Array.from({ length: 20 }, (_, i) => ({
                    type: 'rect',
                    key: String(i),
                    props: { width: 20, height: 20 },
                    children: [],
                })),
            },
        ]);
        const grid = engine.scene.children[0];
        expect(grid.props._gridContentHeight).toBe(1000);
        expect(grid.children.map((child) => child.props._gridVirtualIndex)).toEqual([0, 1, 2, 3]);
        engine.wheel({
            currentTarget: canvas,
            clientX: 50,
            clientY: 50,
            deltaY: 250,
            preventDefault: vi.fn(),
        });
        expect(grid.children.map((child) => child.props._gridVirtualIndex)).toEqual([
            3, 4, 5, 6, 7, 8,
        ]);
        engine.destroy();
    });

    it('reconciles simple virtual grid content without rebuilding unrelated scene nodes', () => {
        const canvas = {
            width: 400,
            height: 200,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 200 }),
        } as HTMLCanvasElement;
        const bridge = {
            setOverlayVisible: () => {},
            destroy: () => {},
        } as unknown as WebInputBridge;
        let siblingReads = 0;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
        engine.update([
            {
                type: 'grid',
                key: 'grid',
                props: { columns: 1, width: 100, height: 100, cellHeight: 20, virtual: true },
                children: Array.from({ length: 1_000 }, (_, i) => ({
                    type: 'gridItem',
                    key: String(i),
                    props: {},
                    children: [
                        { type: 'text', key: null, props: { text: String(i) }, children: [] },
                    ],
                })),
            },
            {
                type: 'rect',
                key: 'sibling',
                props: {
                    get x() {
                        siblingReads++;
                        return 300;
                    },
                },
                children: [],
            },
        ]);
        const readsBeforeScroll = siblingReads;
        engine.wheel({
            currentTarget: canvas,
            clientX: 50,
            clientY: 50,
            deltaY: 1000,
            preventDefault: vi.fn(),
        });
        const grid = engine.scene.children[0];
        expect(grid.props._scrollTop).toBe(1000);
        expect(grid.children.some((child) => child.children[0].props.text === '50')).toBe(true);
        expect(siblingReads).toBe(readsBeforeScroll);
        engine.destroy();
    });

    it('reuses a memoized React grid layout but rebuilds it when the element changes', () => {
        const grid = React.createElement(Grid, {
            columns: 1,
            width: 100,
            height: 100,
            cellHeight: 20,
            virtual: true,
        });
        const first = compileChildren(grid);
        const second = compileChildren(grid);
        expect(second[0]).toBe(first[0]);
        const state = new EngineState();
        const core = {} as EngineCore;
        const identity = [1, 0, 0, 1, 0, 0] as const;
        prepare(core, state, first, identity, true, 'root', []);
        const cached = state.virtualGridLayouts.get('root/i0');
        prepare(core, state, second, identity, true, 'root', []);
        expect(state.virtualGridLayouts.get('root/i0')).toBe(cached);

        const changed = compileChildren(
            React.createElement(Grid, {
                columns: 1,
                width: 200,
                height: 100,
                cellHeight: 20,
                virtual: true,
            }),
        );
        prepare(core, state, changed, identity, true, 'root', []);
        expect(state.virtualGridLayouts.get('root/i0')).not.toBe(cached);
    });

    it('rebuilds layouts for mutable VNodes passed directly to the engine', () => {
        const canvas = { width: 100, height: 100 } as HTMLCanvasElement;
        const bridge = {
            setOverlayVisible: () => {},
            destroy: () => {},
        } as unknown as WebInputBridge;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
        const tree: VNode[] = [
            {
                type: 'grid',
                key: 'grid',
                props: { columns: 1, width: 100, height: 100, cellHeight: 20, virtual: true },
                children: [{ type: 'gridItem', key: 'item', props: { rowSpan: 1 }, children: [] }],
            },
        ];
        engine.update(tree);
        expect(engine.scene.children[0].props._gridContentHeight).toBe(20);
        tree[0].children[0].props.rowSpan = 3;
        engine.update(tree);
        expect(engine.scene.children[0].props._gridContentHeight).toBe(60);
        engine.destroy();
    });

    it('reconciles the visible window on wheel and preserves overlapping unkeyed items', () => {
        const canvas = {
            width: 100,
            height: 100,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
        } as HTMLCanvasElement;
        const mount = vi.fn(() => vi.fn());
        const bridge = {
            mount,
            update: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        } as unknown as WebInputBridge;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
        const onScroll = vi.fn();
        const tree: VNode[] = [
            {
                type: 'grid',
                key: 'grid',
                props: {
                    columns: 1,
                    width: 100,
                    height: 100,
                    cellHeight: 20,
                    virtual: true,
                    onScroll,
                },
                children: Array.from({ length: 10_000 }, (_, index) => item(index, false)),
            },
        ];
        engine.update(tree);
        const grid = engine.scene.children[0];
        const overlapping = grid.children.find((child) => child.props._gridVirtualIndex === 3);
        expect(grid.children.length).toBeLessThan(10);
        expect(mount).toHaveBeenCalledTimes(grid.children.length);

        engine.wheel({
            currentTarget: canvas,
            clientX: 50,
            clientY: 50,
            deltaY: 40,
            preventDefault: vi.fn(),
        });
        expect(onScroll).toHaveBeenLastCalledWith(40);
        expect(grid.children.find((child) => child.props._gridVirtualIndex === 3)).toBe(
            overlapping,
        );
        expect(grid.children.find((child) => child.props._gridVirtualIndex === 3)?.props.y).toBe(
            20,
        );

        engine.wheel({
            currentTarget: canvas,
            clientX: 50,
            clientY: 50,
            deltaY: 300_000,
            preventDefault: vi.fn(),
        });
        expect(onScroll).toHaveBeenLastCalledWith(199_900);
        expect(grid.children.length).toBeLessThan(10);
        expect(grid.children.at(-1)?.props._gridVirtualIndex).toBe(9999);
        expect(grid.children.at(-1)?.children[0].props.value).toBe('9999');

        engine.update([{ ...tree[0], children: tree[0].children.slice(0, 3) }]);
        expect(grid.props._scrollTop).toBe(0);
        expect(grid.children).toHaveLength(3);
        expect(grid.children[0].children[0].props.value).toBe('0');
        engine.destroy();
    });

    it('updates the visible window during scrollbar dragging', () => {
        const canvas = {
            width: 100,
            height: 100,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
            setPointerCapture: vi.fn(),
            hasPointerCapture: () => true,
            releasePointerCapture: vi.fn(),
        } as unknown as HTMLCanvasElement;
        const bridge = {
            mount: () => () => {},
            update: () => {},
            setOverlayVisible: () => {},
            destroy: () => {},
        } as unknown as WebInputBridge;
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
        engine.update([
            {
                type: 'grid',
                key: 'grid',
                props: { columns: 1, width: 100, height: 100, cellHeight: 20, virtual: true },
                children: Array.from({ length: 10_000 }, (_, index) => item(index)),
            },
        ]);
        const event = {
            currentTarget: canvas,
            clientX: 97,
            clientY: 5,
            pointerId: 1,
            preventDefault: vi.fn(),
        };
        engine.pointerDown(event);
        expect(engine.isScrollbarDragging(1)).toBe(true);
        engine.pointerMove({ ...event, clientY: 87 });
        const grid = engine.scene.children[0];
        expect(grid.props._scrollTop).toBe(199_900);
        expect(grid.children.length).toBeLessThan(10);
        expect(grid.children.at(-1)?.props._key).toBe('gridItem:9999');
        engine.pointerUp({ ...event, clientY: 87 });
        expect(engine.isScrollbarDragging(1)).toBe(false);
        engine.destroy();
    });

    it('routes clicks to the item at its scrolled position', () => {
        const canvas = {
            width: 100,
            height: 100,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
            setPointerCapture: () => {},
            hasPointerCapture: () => false,
        } as unknown as HTMLCanvasElement;
        const bridge = {
            setOverlayVisible: () => {},
            destroy: () => {},
        } as unknown as WebInputBridge;
        const onClick = vi.fn();
        const engine = new CanvasEngine({ canvas } as CanvasRenderingContext2D, bridge);
        engine.update([
            {
                type: 'grid',
                key: 'grid',
                props: { columns: 1, width: 100, height: 100, cellHeight: 20, virtual: true },
                children: Array.from({ length: 1_000 }, (_, index) => ({
                    type: 'gridItem',
                    key: String(index),
                    props: {},
                    children: [
                        {
                            type: 'button',
                            key: null,
                            props: { width: 80, height: 20, onClick: () => onClick(index) },
                            children: [],
                        },
                    ],
                })),
            },
        ]);
        const point = { currentTarget: canvas, clientX: 10, clientY: 10, preventDefault: () => {} };
        engine.wheel({ ...point, deltaY: 1000 });
        engine.pointerDown({ ...point, pointerId: 1 });
        engine.pointerUp({ ...point, pointerId: 1 });
        expect(onClick).toHaveBeenCalledWith(50);
        engine.destroy();
    });
});
