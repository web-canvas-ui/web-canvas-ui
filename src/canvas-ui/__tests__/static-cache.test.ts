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
            roundRect: vi.fn(),
            fill,
            stroke: vi.fn(),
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

    it('falls back for explicit invalidation, export and custom drawing', () => {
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
                group(0, [
                    {
                        type: 'customDraw',
                        key: null,
                        props: { draw, width: 10, height: 10 },
                        children: [],
                    },
                ]),
                group(1),
                group(2),
            ],
            () => {},
        );
        root.children[1].children[0].setProps({ x: 5 });
        const created = document.createElement.mock.calls.length;
        renderer.render(context, root);
        expect(draw).toHaveBeenCalledOnce();
        expect(document.createElement).toHaveBeenCalledTimes(created);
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
