import { describe, expect, it, vi } from 'vitest';
import { CanvasRenderer } from '../renderer';
import { SceneNode } from '../scene';
import { drawGlassButton } from '../glass-components/GlassButton';
import { drawGlassCard } from '../glass-components/GlassCard';
import { drawGlassSlider } from '../glass-components/GlassSlider';
import { drawGlassSwitch } from '../glass-components/GlassSwitch';
import { drawGlassRadio, drawGlassCheckbox } from '../glass-components/GlassChoice';
import { drawGlassInput } from '../glass-components/GlassInput';

vi.mock('../glass-components/GlassButton', () => ({ drawGlassButton: vi.fn() }));
vi.mock('../glass-components/GlassCard', () => ({ drawGlassCard: vi.fn() }));
vi.mock('../glass-components/GlassSlider', () => ({ drawGlassSlider: vi.fn() }));
vi.mock('../glass-components/GlassSwitch', () => ({ drawGlassSwitch: vi.fn() }));
vi.mock('../glass-components/GlassChoice', () => ({
    drawGlassRadio: vi.fn(),
    drawGlassCheckbox: vi.fn(),
}));
vi.mock('../glass-components/GlassInput', () => ({ drawGlassInput: vi.fn() }));

function makeContext() {
    const fill = vi.fn();
    const drawImage = vi.fn();
    const createContext = (canvas: object) =>
        ({
            canvas,
            globalAlpha: 1,
            globalCompositeOperation: 'source-over',
            filter: 'none',
            shadowColor: 'rgba(0, 0, 0, 0)',
            getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
            save: vi.fn(),
            restore: vi.fn(),
            setTransform: vi.fn(),
            translate: vi.fn(),
            rotate: vi.fn(),
            scale: vi.fn(),
            clearRect: vi.fn(),
            beginPath: vi.fn(),
            rect: vi.fn(),
            roundRect: vi.fn(),
            clip: vi.fn(),
            fill,
            fillRect: vi.fn(),
            drawImage,
        }) as unknown as CanvasRenderingContext2D;
    const offscreen = { width: 0, height: 0, getContext: vi.fn() };
    const document = { createElement: vi.fn(() => offscreen) };
    const canvas = { width: 100, height: 100, ownerDocument: document };
    const context = createContext(canvas);
    offscreen.getContext.mockReturnValue(createContext(offscreen));
    return { context, fill, drawImage, document };
}

function makeGrid() {
    const root = new SceneNode('root');
    root.syncChildren(
        [
            {
                type: 'grid',
                key: 'grid',
                props: { virtual: true, height: 50, _gridWidth: 50, _gridContentHeight: 50 },
                children: [
                    { type: 'rect', key: 'item', props: { width: 30, height: 30 }, children: [] },
                ],
            },
        ],
        () => {},
    );
    return root;
}

describe('virtual grid rendering', () => {
    it('draws directly when offscreen surfaces are unavailable', () => {
        const { context, fill, drawImage } = makeContext();
        Object.defineProperty(context.canvas, 'ownerDocument', { value: undefined });
        vi.stubGlobal('OffscreenCanvas', undefined);
        try {
            const renderer = new CanvasRenderer();
            expect(() => renderer.render(context, makeGrid())).not.toThrow();
            expect(fill).toHaveBeenCalled();
            expect(drawImage).not.toHaveBeenCalled();
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it.each([
        'glassButton',
        'glassCard',
        'glassSlider',
        'glassSwitch',
        'glassRadio',
        'glassCheckbox',
        'glassInput',
    ] as const)(
        'draws %s against the live background instead of an isolated grid bitmap',
        (type) => {
            const { context, document } = makeContext();
            const draw = vi.mocked(
                type === 'glassInput'
                    ? drawGlassInput
                    : type === 'glassCard'
                      ? drawGlassCard
                      : type === 'glassRadio'
                        ? drawGlassRadio
                        : type === 'glassCheckbox'
                          ? drawGlassCheckbox
                          : type === 'glassSwitch'
                            ? drawGlassSwitch
                            : type === 'glassSlider'
                              ? drawGlassSlider
                              : drawGlassButton,
            );
            draw.mockClear();
            const root = makeGrid();
            root.children[0].syncChildren(
                [{ type, key: 'glass', props: {}, children: [] }],
                () => {},
            );
            const renderer = new CanvasRenderer();
            renderer.render(context, root);
            renderer.render(context, root);
            expect(document.createElement).not.toHaveBeenCalled();
            expect(draw).toHaveBeenCalledTimes(2);
            expect(draw.mock.calls.every(([target]) => target === context)).toBe(true);
        },
    );

    it('reuses unchanged grid pixels and redraws after content or explicit invalidation', () => {
        const { context, fill, drawImage, document } = makeContext();
        const renderer = new CanvasRenderer();
        const root = makeGrid();
        const grid = root.children[0];
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(1);
        expect(document.createElement).toHaveBeenCalledTimes(1);
        root.markDirty();
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(1);
        expect(drawImage).toHaveBeenCalledTimes(2);

        grid.children[0].setProps({ color: 'red' });
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(2);
        grid.setProps({ _scrollTop: 10 });
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(3);
        renderer.invalidateGridCache();
        renderer.render(context, root);
        expect(fill).toHaveBeenCalledTimes(4);
        renderer.render(context, root, false);
        expect(fill).toHaveBeenCalledTimes(5);
    });

    it('does not cache grids with dynamic drawing', () => {
        const { context, document } = makeContext();
        const root = makeGrid();
        const draw = vi.fn();
        root.children[0].syncChildren(
            [
                {
                    type: 'customDraw',
                    key: null,
                    props: { width: 10, height: 10, draw },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.render(context, root);
        renderer.render(context, root);
        expect(draw).toHaveBeenCalledTimes(2);
        expect(document.createElement).not.toHaveBeenCalled();
    });
});
