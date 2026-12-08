import { describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../engine';
import { CanvasRenderer } from '../renderer';
import { SceneNode } from '../scene';
import type { AccessibilitySnapshot, VNode, WebInputBridge } from '../types';

function makeContext() {
    const fill = vi.fn();
    const drawImage = vi.fn();
    const font = {
        status: 'loaded',
        family: 'sans-serif',
        style: 'normal',
        weight: '400',
        stretch: 'normal',
    };
    const document = {
        fonts: {
            status: 'loaded',
            forEach: (callback: (item: typeof font) => void) => callback(font),
        },
        defaultView: { getComputedStyle: () => ({ direction: 'ltr' }) },
        createElement: vi.fn(),
    };
    const createContext = (canvas: object) =>
        ({
            canvas,
            globalAlpha: 1,
            globalCompositeOperation: 'source-over',
            filter: 'none',
            shadowColor: 'rgba(0, 0, 0, 0)',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
            getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
            getLineDash: () => [],
            setLineDash: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            setTransform: vi.fn(),
            translate: vi.fn(),
            rotate: vi.fn(),
            scale: vi.fn(),
            clearRect: vi.fn(),
            beginPath: vi.fn(),
            rect: vi.fn(),
            arc: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            closePath: vi.fn(),
            clip: vi.fn(),
            roundRect: vi.fn(),
            fill,
            stroke: vi.fn(),
            strokeRect: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            measureText: (text: string) => ({ width: text.length * 8 }),
            createLinearGradient: () => ({ addColorStop: vi.fn() }),
            createRadialGradient: () => ({ addColorStop: vi.fn() }),
            drawImage,
        }) as unknown as CanvasRenderingContext2D;
    document.createElement.mockImplementation(() => {
        const canvas = { width: 0, height: 0, ownerDocument: document, getContext: vi.fn() };
        canvas.getContext.mockReturnValue(createContext(canvas));
        return canvas;
    });
    const canvas = { width: 100, height: 100, ownerDocument: document };
    return { context: createContext(canvas), document, fill, drawImage, font };
}

function group(index: number, children?: VNode[]): VNode {
    return {
        type: 'group',
        key: String(index),
        props: {},
        children: children ?? [{ type: 'rect', key: null, props: { x: index }, children: [] }],
    };
}

function scene() {
    const root = new SceneNode('root');
    root.syncChildren([group(0), group(1), group(2), group(3)], () => {});
    return root;
}

describe('static layer cache', () => {
    it('repaints menu interaction within the transformed menu bounds', () => {
        const { context } = makeContext();
        context.canvas.width = 880;
        context.canvas.height = 820;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'menu',
                    key: 'menu',
                    props: {
                        x: 100,
                        y: 120,
                        rotation: 0.1,
                        scaleX: 1.2,
                        width: 200,
                        height: 100,
                        items: [
                            {
                                key: 'root',
                                label: 'Root',
                                children: Array.from({ length: 10 }, (_, i) => ({
                                    key: String(i),
                                    label: `Item ${i}`,
                                })),
                            },
                        ],
                        _menuExpandedKeys: ['root'],
                    },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const menu = root.children[0];
        for (const patch of [
            { _menuHoveredKey: 'root' },
            { _menuSelectedKey: '1' },
            { _menuScrollTop: 40 },
            { _menuExpandedKeys: [] },
        ]) {
            menu.setProps(patch);
            renderer.render(context, root);
            expect(renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(renderer.getLastRenderStats()!.paintPixels).toBeLessThan(0.1 * 880 * 820);
        }
        menu.setProps({ width: 220 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('repaints pagination changes locally but clears a previously open dropdown fully', () => {
        const { context } = makeContext();
        context.canvas.width = 880;
        context.canvas.height = 820;
        let snapshot: AccessibilitySnapshot = { controls: [], order: [] };
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: () => {},
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            syncAccessibility: (next) => {
                snapshot = next;
            },
            destroy: vi.fn(),
        });
        engine.update([
            {
                type: 'pagination',
                key: 'pagination',
                props: { x: 100, y: 100, total: 1000 },
                children: [],
            },
            { type: 'tabs', key: 'unrelated', props: { x: 400, width: 200 }, children: [] },
        ]);
        engine.setStaticCacheEnabled(true);
        engine.render();
        const sibling = engine.scene.children[1];
        const revision = sibling.revision;
        snapshot.controls.find((item) => item.label === 'Next page')?.activate?.();
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(sibling.revision).toBe(revision);
        snapshot.controls.find((item) => item.label === 'Items per page')?.change?.('20');
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(sibling.revision).toBe(revision);

        const dropdown = engine.scene.children[0].children.find(
            (child) => child.props._rawKey === 'page-size',
        );
        expect(dropdown).toBeDefined();
        dropdown?.setProps({ open: true });
        engine.render();
        snapshot.controls.find((item) => item.label === 'Items per page')?.change?.('50');
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
        engine.destroy();
    });

    it('repaints controlled pagination when only the page or page size changes', () => {
        const { context } = makeContext();
        context.canvas.width = 880;
        context.canvas.height = 820;
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: () => {},
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            syncAccessibility: vi.fn(),
            destroy: vi.fn(),
        });
        const update = (current: number, pageSize: number) =>
            engine.update([
                {
                    type: 'pagination',
                    key: 'pagination',
                    props: { x: 100, y: 100, total: 1000, current, pageSize },
                    children: [],
                },
            ]);
        update(1, 10);
        engine.setStaticCacheEnabled(true);
        engine.render();
        update(2, 10);
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        update(1, 50);
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        engine.destroy();
    });

    it('repaints table selection without reconciling unrelated siblings', () => {
        const { context } = makeContext();
        context.canvas.width = 880;
        context.canvas.height = 820;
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
        const engine = new CanvasEngine(context, bridge);
        const rows = Array.from({ length: 20 }, (_, i) => ({ key: String(i), name: `Row ${i}` }));
        engine.update([
            {
                type: 'table',
                key: 'table',
                props: {
                    x: 100,
                    y: 100,
                    width: 240,
                    height: 160,
                    columns: [{ key: 'name', title: 'Name', width: 160 }],
                    rows,
                    selectable: true,
                },
                children: [],
            },
            { type: 'tabs', key: 'unrelated', props: { x: 400, width: 200 }, children: [] },
        ]);
        engine.setStaticCacheEnabled(true);
        engine.render();
        const sibling = engine.scene.children[1];
        const revision = sibling.revision;
        const activate = (label: string) => {
            const control = snapshot.controls.find((item) => item.label.includes(label));
            expect(control?.activate).toBeDefined();
            control?.activate?.();
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(sibling.revision).toBe(revision);
        };
        activate('Row 0');
        expect(snapshot.controls.find((item) => item.label.includes('Row 0'))?.checked).toBe(true);
        activate('Row 1');
        activate('Select all rows');
        expect(
            snapshot.controls.find((item) => item.label.includes('Deselect all rows'))?.checked,
        ).toBe(true);
        activate('Deselect all rows');
        expect(snapshot.controls.find((item) => item.label.includes('Row 0'))?.checked).toBe(false);
        engine.destroy();
    });

    it('repaints controlled table selection after an owner update', () => {
        const { context } = makeContext();
        context.canvas.width = 880;
        context.canvas.height = 820;
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: () => {},
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            syncAccessibility: vi.fn(),
            destroy: vi.fn(),
        });
        const props = {
            x: 100,
            y: 100,
            width: 240,
            height: 160,
            columns: [{ key: 'name', title: 'Name', width: 160 }],
            rows: [
                { key: 'a', name: 'Alice' },
                { key: 'b', name: 'Bob' },
            ],
            selectable: true,
        };
        const update = (selectedRowKeys: string[]) =>
            engine.update([
                { type: 'table', key: 'table', props: { ...props, selectedRowKeys }, children: [] },
            ]);
        update([]);
        engine.setStaticCacheEnabled(true);
        engine.render();
        update(['a']);
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.scene.children[0].children[1].children[0].children[0].props.value).toEqual([
            'a',
        ]);
        update(['a', 'b']);
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.scene.children[0].children[0].children[1].props.ariaLabel).toBe(
            'Deselect all rows',
        );
        engine.destroy();
    });

    it('reuses unchanged siblings and invalidates a layer when one of them changes', () => {
        const { context, document, fill, drawImage } = makeContext();
        const root = scene();
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(4);
        root.children[0].children[0].setProps({ x: 10 });
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(8);
        expect(document.createElement).toHaveBeenCalledTimes(1);
        root.children[0].children[0].setProps({ x: 20 });
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(9);
        expect(drawImage).toHaveBeenCalledTimes(2);
        root.children[0].children[0].setProps({ x: 30 });
        root.children[2].children[0].setProps({ color: 'red' });
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(13);
        expect(drawImage).toHaveBeenCalledTimes(2);
    });

    it('preserves order with static layers on both sides of a changing subtree', () => {
        const { context, document, fill, drawImage } = makeContext();
        const root = new SceneNode('root');
        root.syncChildren([group(0), group(1), group(2), group(3), group(4)], () => {});
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[2].children[0].setProps({ x: 10 });
        renderer.render(context, root);
        root.children[2].children[0].setProps({ x: 20 });
        renderer.render(context, root);
        expect(document.createElement).toHaveBeenCalledTimes(2);
        expect(drawImage).toHaveBeenCalledTimes(4);
        expect(fill).toHaveBeenCalledTimes(11);
        expect(drawImage.mock.invocationCallOrder[2]).toBeLessThan(
            fill.mock.invocationCallOrder[10],
        );
        expect(fill.mock.invocationCallOrder[10]).toBeLessThan(
            drawImage.mock.invocationCallOrder[3],
        );
    });

    it('uses a clipped partial frame for glass paint-only animation', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                group(0),
                group(1),
                {
                    type: 'glassButton',
                    key: 'glass',
                    props: { x: 40, y: 40, width: 80, height: 30 },
                    children: [],
                },
                group(2),
                group(3),
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const clearRect = vi.mocked(context.clearRect);
        clearRect.mockClear();
        root.children[2].setProps({ _hoverProgress: 0.5 });
        renderer.render(context, root);
        expect(clearRect).toHaveBeenCalledOnce();
        const [, , width, height] = clearRect.mock.calls[0];
        expect(width).toBeLessThan(context.canvas.width);
        expect(height).toBeLessThan(context.canvas.height);
        expect(vi.mocked(context.clip)).toHaveBeenCalled();
        expect(renderer.getLastRenderStats()).toMatchObject({
            mode: 'partial',
            paintPixels: width * height,
            canvasPixels: context.canvas.width * context.canvas.height,
        });
    });

    it.each(['input', 'glassInput', 'textarea', 'inputNumber'] as const)(
        'partially repaints %s editing, focus and selection without rebuilding hit geometry',
        (type) => {
            const { context } = makeContext();
            context.canvas.width = 800;
            context.canvas.height = 600;
            const root = new SceneNode('root');
            root.syncChildren(
                [
                    {
                        type,
                        key: null,
                        props: { x: 300, y: 200, width: 180, value: 'old' },
                        children: [],
                    },
                ],
                () => {},
            );
            const renderer = new CanvasRenderer();
            renderer.setStaticCacheEnabled(true);
            renderer.render(context, root);
            const hitRevision = root.hitRevision;
            root.children[0].setProps({
                value: 'new text',
                focused: true,
                cursorPos: 2,
                _selectionActive: true,
                _selectionEnd: 4,
                _scrollLeft: 3,
                _scrollTop: 1,
                ...(type === 'inputNumber' ? { _numberValue: 3, _numberInvalid: false } : {}),
            });
            renderer.render(context, root);
            expect(root.hitRevision).toBe(hitRevision);
            expect(renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(renderer.getLastRenderStats()!.paintPixels).toBeLessThan(800 * 600);
        },
    );

    it('falls back when a parent transform changes alongside an edited control', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'group',
                    key: null,
                    props: { x: 10 },
                    children: [{ type: 'input', key: null, props: { value: 'old' }, children: [] }],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].setProps({ x: 100 });
        root.children[0].children[0].setProps({ value: 'new' });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('falls back when text moves while its measured size changes', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'text',
                    key: null,
                    props: { x: 100, text: 'a', _textWidth: 10 },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].setProps({ x: 200, text: 'longer', _textWidth: 50 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('repaints the clipped grid bounds when scrolling replaces virtual children', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'grid',
                    key: 'grid',
                    props: {
                        x: 100,
                        y: 100,
                        width: 120,
                        _gridWidth: 120,
                        height: 80,
                        _gridContentHeight: 1000,
                        _scrollTop: 0,
                        virtual: true,
                    },
                    children: [{ type: 'rect', key: 'a', props: { width: 20 }, children: [] }],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const grid = root.children[0];
        grid.setProps({ _scrollTop: 100 });
        grid.syncChildren(
            [{ type: 'rect', key: 'b', props: { width: 20 }, children: [] }],
            () => {},
        );
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(vi.mocked(context.clearRect)).toHaveBeenLastCalledWith(97, 97, 126, 86);
    });

    it('repaints the clipped carousel bounds as items move and change visibility', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'carousel',
                    key: 'carousel',
                    props: { x: 100, y: 100, width: 120, height: 80, _itemCount: 2 },
                    children: [
                        {
                            type: 'carouselItem',
                            key: 'first',
                            props: { x: 0 },
                            children: [
                                { type: 'rect', key: null, props: { width: 120 }, children: [] },
                            ],
                        },
                        {
                            type: 'carouselItem',
                            key: 'second',
                            props: { x: 120, visible: false },
                            children: [
                                {
                                    type: 'rect',
                                    key: null,
                                    props: { width: 120, visible: false },
                                    children: [],
                                },
                            ],
                        },
                    ],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const carousel = root.children[0];
        carousel.setProps({ _activeIndex: 1, _transitionProgress: 0.5 });
        carousel.children[0].setProps({ x: -60 });
        carousel.children[1].setProps({ x: 60, visible: true });
        carousel.children[1].children[0].setProps({ visible: true });
        vi.mocked(context.clearRect).mockClear();
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(context.clearRect).toHaveBeenCalledWith(79, 79, 162, 122);

        carousel.children[0].setProps({ x: -120, visible: false });
        carousel.children[1].setProps({ x: 0 });
        root.markPaintDirty();
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');

        carousel.setProps({ x: 200 });
        carousel.children[1].setProps({ x: 1 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('falls back to a full frame when a carousel ancestor also changes', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'group',
                    key: 'parent',
                    props: { x: 20 },
                    children: [
                        {
                            type: 'carousel',
                            key: 'carousel',
                            props: { width: 120, height: 80, _itemCount: 2 },
                            children: [
                                {
                                    type: 'carouselItem',
                                    key: 'item',
                                    props: { x: 0 },
                                    children: [],
                                },
                            ],
                        },
                    ],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const parent = root.children[0];
        parent.setProps({ x: 40 });
        parent.children[0].children[0].setProps({ x: 20 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('repaints a scrolled viewport and falls back for global or popup changes', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'scrollView',
                    key: 'scroll',
                    props: { x: 100, y: 100, width: 200, height: 100, _scrollTop: 0 },
                    children: [
                        {
                            type: 'rect',
                            key: 'content',
                            props: { y: 0, width: 200, height: 300 },
                            children: [],
                        },
                        {
                            type: 'popoverContent',
                            key: 'popup',
                            props: { visible: false, width: 100, height: 60 },
                            children: [],
                        },
                    ],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const scroll = root.children[0];
        scroll.setProps({ _scrollTop: 60 });
        scroll.children[0].setProps({ y: -60 });
        vi.mocked(context.clearRect).mockClear();
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(context.clearRect).toHaveBeenCalledWith(97, 97, 206, 106);

        scroll.setProps({ _scrollTop: 80 });
        scroll.children[0].setProps({ y: -80 });
        root.markPaintDirty();
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');

        scroll.children[1].setProps({ visible: true });
        renderer.render(context, root);
        scroll.setProps({ _scrollTop: 100 });
        scroll.children[0].setProps({ y: -100 });
        scroll.children[1].setProps({ visible: false });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('partially repaints ordinary button presses and switch changes', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'button',
                    key: 'button',
                    props: { x: 40, y: 40, width: 120, height: 40, text: 'Save', pressed: false },
                    children: [],
                },
                {
                    type: 'switch',
                    key: 'switch',
                    props: { x: 40, y: 100, width: 44, height: 24, checked: false },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);

        root.children[0].setProps({ pressed: true });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');

        root.children[1].setProps({ checked: true });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
    });

    it('allows partial repaint with closed popups but redraws fully when they open or close', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'button',
                    key: 'button',
                    props: { x: 40, y: 40, width: 120, height: 40, pressed: false },
                    children: [],
                },
                {
                    type: 'popover',
                    key: 'popover',
                    props: {},
                    children: [
                        {
                            type: 'popoverContent',
                            key: null,
                            props: { visible: false, width: 100, height: 60 },
                            children: [],
                        },
                    ],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        const button = root.children[0];
        const content = root.children[1].children[0];
        renderer.render(context, root);

        button.setProps({ pressed: true });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');

        content.setProps({ visible: true });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
        button.setProps({ pressed: false });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');

        root.children[1].setProps({ visible: false });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
        button.setProps({ pressed: true });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        root.children[1].setProps({ visible: true });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');

        content.setProps({ visible: false });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
        button.setProps({ pressed: false });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
    });

    it('assigns a new render identifier even when consecutive metrics are identical', () => {
        const { context } = makeContext();
        const root = scene();
        const renderer = new CanvasRenderer();
        renderer.render(context, root);
        const firstId = renderer.getLastRenderStats()?.renderId;
        expect(firstId).toBeDefined();
        expect(renderer.getLastRenderStats()?.renderId).toBe(firstId);
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.renderId).toBe(Number(firstId) + 1);
    });

    it('falls back to a full frame when glass geometry changes', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassButton',
                    key: 'glass',
                    props: { x: 40, y: 40, width: 80, height: 30 },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const clearRect = vi.mocked(context.clearRect);
        clearRect.mockClear();
        root.children[0].setProps({ x: 80 });
        renderer.render(context, root);
        expect(clearRect).toHaveBeenCalledOnce();
        expect(clearRect).toHaveBeenCalledWith(0, 0, 500, 500);
        expect(renderer.getLastRenderStats()).toMatchObject({
            mode: 'full',
            paintPixels: 250000,
            canvasPixels: 250000,
        });
    });

    it('keeps a slider and same-size text update in one partial frame', () => {
        const { context } = makeContext();
        context.canvas.width = 880;
        context.canvas.height = 820;
        const root = new SceneNode('root');
        const firstClick = vi.fn();
        const secondClick = vi.fn();
        root.syncChildren(
            [
                {
                    type: 'text',
                    key: 'volume',
                    props: {
                        x: 40,
                        y: 80,
                        text: 'Volume: 40',
                        _textWidth: 70,
                        _textHeight: 16,
                    },
                    children: [],
                },
                {
                    type: 'glassSlider',
                    key: 'slider',
                    props: { x: 40, y: 196, width: 280, height: 32, value: 40 },
                    children: [],
                },
                {
                    type: 'button',
                    key: 'button',
                    props: { x: 360, y: 128, width: 120, height: 40, onClick: firstClick },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.syncChildren(
            [
                {
                    type: 'text',
                    key: 'volume',
                    props: {
                        x: 40,
                        y: 80,
                        text: 'Volume: 41',
                        _textWidth: 70,
                        _textHeight: 16,
                    },
                    children: [],
                },
                {
                    type: 'glassSlider',
                    key: 'slider',
                    props: { x: 40, y: 196, width: 280, height: 32, value: 41 },
                    children: [],
                },
                {
                    type: 'button',
                    key: 'button',
                    props: { x: 360, y: 128, width: 120, height: 40, onClick: secondClick },
                    children: [],
                },
            ],
            () => {},
        );
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(
            Number(renderer.getLastRenderStats()?.paintPixels) /
                Number(renderer.getLastRenderStats()?.canvasPixels),
        ).toBeLessThan(0.2);
        root.children[0].setProps({
            text: 'Volume: 100',
            _textWidth: 80,
            _textHeight: 16,
        });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(renderer.getLastRenderStats()?.paintPixels).toBeLessThan(0.2 * 880 * 820);
    });

    it('uses thumb-only bounds when a glass slider is held and checkbox selections change', () => {
        const { context } = makeContext();
        context.canvas.width = 880;
        context.canvas.height = 820;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassSlider',
                    key: 'slider',
                    props: { x: 40, y: 196, width: 280, height: 32, value: 40 },
                    children: [],
                },
                {
                    type: 'glassCheckbox',
                    key: 'checkbox',
                    props: {
                        x: 40,
                        y: 440,
                        options: ['多选一', '多选二', '多选三'],
                        value: ['多选一'],
                    },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].setProps({ _dragProgress: 1, _dragging: true });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(
            Number(renderer.getLastRenderStats()?.paintPixels) /
                Number(renderer.getLastRenderStats()?.canvasPixels),
        ).toBeLessThan(0.05);

        root.children[1].setProps({ value: ['多选一', '多选二'] });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(
            Number(renderer.getLastRenderStats()?.paintPixels) /
                Number(renderer.getLastRenderStats()?.canvasPixels),
        ).toBeLessThan(0.05);
    });

    it('repaints previous and current glass radio selections across multiple updates in a frame', () => {
        const { context } = makeContext();
        context.canvas.width = 880;
        context.canvas.height = 820;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassRadio',
                    key: 'radio',
                    props: { x: 100, y: 100, options: ['A', 'B', 'C'], value: 'A' },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const radio = root.children[0];
        const clearRect = vi.mocked(context.clearRect);

        radio.setProps({ value: 'C', _glassHoverIndex: 2 });
        radio.setProps({ _hoverProgress: 0.5 });
        clearRect.mockClear();
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        let [left, , width] = clearRect.mock.calls[0];
        expect(left).toBeLessThanOrEqual(109);
        expect(left + width).toBeGreaterThanOrEqual(229);

        radio.setProps({ value: 'A', _glassHoverIndex: 0 });
        radio.setProps({ _hoverProgress: 0.8 });
        clearRect.mockClear();
        renderer.render(context, root);
        [left, , width] = clearRect.mock.calls[0];
        expect(left).toBeLessThanOrEqual(109);
        expect(left + width).toBeGreaterThanOrEqual(229);

        radio.setProps({ _glassHoverIndex: 2, _hoverProgress: 0.6 });
        clearRect.mockClear();
        renderer.render(context, root);
        [left, , width] = clearRect.mock.calls[0];
        expect(left).toBeLessThanOrEqual(109);
        expect(left + width).toBeGreaterThanOrEqual(229);
    });

    it('keeps repeated slider sweeps partial across text digit boundaries', () => {
        const { context } = makeContext();
        context.canvas.width = 880;
        context.canvas.height = 820;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'text',
                    key: 'volume',
                    props: {
                        x: 40,
                        y: 80,
                        text: 'Clicks: 0 · Volume: 0',
                        _textWidth: 150,
                        _textHeight: 16,
                    },
                    children: [],
                },
                {
                    type: 'glassSlider',
                    key: 'slider',
                    props: { x: 40, y: 196, width: 280, height: 32, value: 0 },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const values = [...Array.from({ length: 101 }, (_, index) => index)];
        values.push(...[...values].reverse().slice(1));
        for (const value of values) {
            root.children[0].setProps({
                text: `Clicks: 0 · Volume: ${value}`,
                _textWidth: 145 + String(value).length * 8,
            });
            root.children[1].setProps({ value, _dragProgress: 1, _dragging: true });
            if (!root.dirty) continue;
            renderer.render(context, root);
            if (renderer.getLastRenderStats()?.mode !== 'partial')
                throw new Error(`Slider frame at value ${value} fell back to full render.`);
            expect(
                Number(renderer.getLastRenderStats()?.paintPixels) /
                    Number(renderer.getLastRenderStats()?.canvasPixels),
            ).toBeLessThan(0.2);
        }
    });

    it('does not allocate layers beyond the pixel budget', () => {
        const { context, document } = makeContext();
        context.canvas.width = 3000;
        context.canvas.height = 4000;
        const root = scene();
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].children[0].setProps({ x: 10 });
        renderer.render(context, root);
        expect(document.createElement).not.toHaveBeenCalled();
    });

    it('falls back for explicit invalidation and export around custom drawing', () => {
        const { context, document, fill } = makeContext();
        const root = scene();
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].children[0].setProps({ x: 10 });
        renderer.render(context, root);
        renderer.invalidateGridCache();
        root.markDirty();
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(12);
        root.children[0].children[0].setProps({ x: 20 });
        renderer.render(context, root, false);
        expect(fill).toHaveBeenCalledTimes(16);

        const draw = vi.fn();
        root.syncChildren(
            [
                group(0),
                group(1),
                group(2),
                {
                    type: 'customDraw',
                    key: null,
                    props: { draw, width: 10, height: 10 },
                    children: [],
                },
                group(3),
                group(4),
                group(5),
            ],
            () => {},
        );
        root.children[3].setProps({ width: 11 });
        const created = document.createElement.mock.calls.length;
        renderer.render(context, root);
        expect(draw).toHaveBeenCalledOnce();
        expect(document.createElement.mock.calls.length).toBeGreaterThan(created);
        root.children[3].setProps({ width: 12 });
        renderer.render(context, root);
        expect(draw).toHaveBeenCalledTimes(2);
        const createdAfterWarmup = document.createElement.mock.calls.length;
        const fillsAfterWarmup = fill.mock.calls.length;
        root.children[3].setProps({ width: 13 });
        renderer.render(context, root);
        expect(draw).toHaveBeenCalledTimes(3);
        expect(document.createElement).toHaveBeenCalledTimes(createdAfterWarmup);
        expect(fill).toHaveBeenCalledTimes(fillsAfterWarmup);
    });

    it('rebuilds cached pixels when the loaded font set changes', () => {
        const { context, document, font } = makeContext();
        const root = scene();
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].children[0].setProps({ x: 10 });
        renderer.render(context, root);
        font.family = 'serif';
        root.children[0].children[0].setProps({ x: 20 });
        renderer.render(context, root);
        expect(document.createElement).toHaveBeenCalledTimes(2);
    });

    it('rebuilds after sibling reorder and falls back for inherited effects', () => {
        const { context, document, drawImage } = makeContext();
        const root = scene();
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].children[0].setProps({ x: 10 });
        renderer.render(context, root);
        root.syncChildren([group(0), group(2), group(1), group(3)], () => {});
        root.children[0].children[0].setProps({ x: 20 });
        renderer.render(context, root);
        expect(document.createElement).toHaveBeenCalledTimes(2);
        const previousDraws = drawImage.mock.calls.length;
        context.shadowBlur = 5;
        root.children[0].children[0].setProps({ x: 30 });
        renderer.render(context, root);
        expect(drawImage).toHaveBeenCalledTimes(previousDraws);
    });

    it('does not cache a subtree whose drawing fails', () => {
        const { context, drawImage } = makeContext();
        const root = new SceneNode('root');
        root.syncChildren(
            [
                group(0),
                group(1, [{ type: 'input', key: null, props: { fontSize: -1 }, children: [] }]),
                group(2),
            ],
            () => {},
        );
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            const renderer = new CanvasRenderer();
            renderer.setStaticCacheEnabled(true);
            renderer.render(context, root);
            root.children[0].children[0].setProps({ x: 10 });
            renderer.render(context, root);
            expect(drawImage).not.toHaveBeenCalled();
            expect(error).toHaveBeenCalled();
        } finally {
            error.mockRestore();
        }
    });
});
