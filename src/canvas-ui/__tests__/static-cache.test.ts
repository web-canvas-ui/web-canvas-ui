import { describe, expect, it, vi } from 'vitest';
import { CanvasRenderer } from '../renderer';
import { SceneNode } from '../scene';
import type { VNode } from '../types';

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
            clip: vi.fn(),
            roundRect: vi.fn(),
            fill,
            stroke: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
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
