import { describe, expect, it, vi } from 'vitest';
import { CanvasRenderer } from '../renderer';
import { SceneNode } from '../scene';
import { multiplyTransform } from '../engine/transform';
import type { Transform, VNode } from '../types';

function context() {
    let matrix: Transform = [1, 0, 0, 1, 0, 0];
    const stack: Transform[] = [];
    const fill = vi.fn();
    const canvas = { width: 100, height: 100 };
    const ctx = {
        canvas,
        globalAlpha: 1,
        globalCompositeOperation: 'source-over',
        filter: 'none',
        shadowColor: 'rgba(0, 0, 0, 0)',
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        lineWidth: 1,
        save: () => stack.push(matrix),
        restore: () => {
            matrix = stack.pop() ?? matrix;
        },
        getTransform: () => ({
            a: matrix[0],
            b: matrix[1],
            c: matrix[2],
            d: matrix[3],
            e: matrix[4],
            f: matrix[5],
        }),
        setTransform: (a: number, b: number, c: number, d: number, e: number, f: number) => {
            matrix = [a, b, c, d, e, f];
        },
        translate: (x: number, y: number) => {
            matrix = multiplyTransform(matrix, { x, y });
        },
        rotate: (rotation: number) => {
            matrix = multiplyTransform(matrix, { rotation });
        },
        scale: (scaleX: number, scaleY: number) => {
            matrix = multiplyTransform(matrix, { scaleX, scaleY });
        },
        clearRect: vi.fn(),
        beginPath: vi.fn(),
        rect: vi.fn(),
        clip: vi.fn(),
        roundRect: vi.fn(),
        arc: vi.fn(),
        fill,
        stroke: vi.fn(),
        strokeRect: vi.fn(),
        fillRect: vi.fn(),
        fillText: vi.fn(),
        measureText: () => ({
            width: 10,
            actualBoundingBoxLeft: 0,
            actualBoundingBoxRight: 10,
            actualBoundingBoxAscent: 10,
            actualBoundingBoxDescent: 3,
        }),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        closePath: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    return { ctx, fill };
}

function node(type: VNode['type'], props: Record<string, unknown>, children: VNode[] = []): VNode {
    return { type, props, children, key: null };
}

function scrollView(children: VNode[], props: Record<string, unknown> = {}): VNode {
    return node('scrollView', { width: 100, height: 100, ...props }, children);
}

describe('ScrollView culling', () => {
    it('keeps offscreen checkboxes when centered labels extend into the viewport', () => {
        const { ctx } = context();
        ctx.measureText = () =>
            ({
                width: 10,
                actualBoundingBoxLeft: 0,
                actualBoundingBoxRight: 10,
                actualBoundingBoxAscent: 50,
                actualBoundingBoxDescent: 2,
            }) as TextMetrics;
        const root = new SceneNode('root');
        root.syncChildren(
            [scrollView([node('checkbox', { y: -30, options: ['Tall'] })])],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(ctx.fillText).toHaveBeenCalledWith('Tall', 23, 38);
    });

    it('keeps offscreen buttons when centered text extends into the viewport', () => {
        const { ctx } = context();
        ctx.measureText = () =>
            ({
                width: 10,
                actualBoundingBoxLeft: 5,
                actualBoundingBoxRight: 5,
                actualBoundingBoxAscent: 50,
                actualBoundingBoxDescent: 2,
            }) as TextMetrics;
        const root = new SceneNode('root');
        root.syncChildren(
            [scrollView([node('button', { y: -30, width: 60, height: 10, text: 'Tall' })])],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(ctx.fillText).toHaveBeenCalledWith('Tall', 30, 29);
    });

    it('keeps circular progress visible when its default ring extends into the viewport', () => {
        const { ctx } = context();
        const root = new SceneNode('root');
        root.syncChildren(
            [scrollView([node('progress', { y: -100, type: 'circle', value: 50 })])],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(ctx.arc).toHaveBeenCalledTimes(5);
        expect(ctx.fill).toHaveBeenCalledOnce();
    });

    it('does not skip drawing nodes outside the Canvas without a ScrollView', () => {
        const { ctx, fill } = context();
        const root = new SceneNode('root');
        root.syncChildren(
            [
                node('rect', { x: 200 }),
                node('group', { x: 200 }, [node('text', { text: 'Outside' })]),
            ],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(fill).toHaveBeenCalledOnce();
        expect(ctx.fillText).toHaveBeenCalledOnce();
    });

    it('skips offscreen shapes without skipping visible descendants or custom callbacks', () => {
        const { ctx, fill } = context();
        const draw = vi.fn();
        const root = new SceneNode('root');
        root.syncChildren(
            [
                scrollView([
                    node('rect', { x: 200 }),
                    node('rect', { x: 99 }),
                    node('circle', { x: 200, radius: 110 }),
                    node('switch', { x: 200 }),
                    node('progress', { x: 200 }),
                    node('group', { x: 200 }, [node('rect', { x: -200 })]),
                    node('customDraw', { x: 200, width: 10, height: 10, draw }),
                ]),
            ],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(fill).toHaveBeenCalledTimes(3);
        expect(draw).toHaveBeenCalledOnce();
    });

    it('accounts for strokes and transformed backing-store coordinates', () => {
        const { ctx, fill } = context();
        ctx.scale(2, 2);
        const root = new SceneNode('root');
        root.syncChildren(
            [
                scrollView(
                    [
                        node('rect', {
                            x: 55,
                            width: 10,
                            height: 10,
                            stroke: 'red',
                            strokeWidth: 12,
                        }),
                        node('rect', { x: 80, width: 10, height: 10 }),
                        node('rect', { x: 60, rotation: Math.PI / 2, width: 10, height: 20 }),
                    ],
                    { width: 50, height: 50 },
                ),
            ],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(fill).toHaveBeenCalledTimes(2);
    });

    it('does not cull when inherited effects could paint outside the shape', () => {
        const { ctx, fill } = context();
        ctx.shadowBlur = 20;
        const root = new SceneNode('root');
        root.syncChildren([scrollView([node('rect', { x: 200 })])], () => {});
        new CanvasRenderer().render(ctx, root);
        expect(fill).toHaveBeenCalledOnce();
    });

    it('skips fully offscreen mixed groups but keeps visible descendants and unknown draws', () => {
        const { ctx } = context();
        const custom = vi.fn();
        const card = (x: number) =>
            node('group', { x }, [
                node('rect', { width: 40, height: 40 }),
                node('text', { text: 'Title' }),
                node('button', { text: 'Open' }),
                node('slider', {}),
                node('input', {}),
                node('checkbox', { options: ['Option'] }),
            ]);
        const root = new SceneNode('root');
        root.syncChildren(
            [
                scrollView([
                    card(200),
                    card(10),
                    node('group', { x: 200 }, [node('text', { x: -200, text: 'Visible' })]),
                    node('group', { x: 200 }, [
                        node('customDraw', { draw: custom, width: 10, height: 10 }),
                    ]),
                ]),
            ],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(ctx.fillText).toHaveBeenCalledTimes(5);
        expect(custom).toHaveBeenCalledOnce();
    });

    it('keeps groups when actual text ink reaches the viewport or alignment is unsupported', () => {
        const { ctx } = context();
        ctx.measureText = () =>
            ({
                width: 10,
                actualBoundingBoxLeft: 110,
                actualBoundingBoxRight: 10,
                actualBoundingBoxAscent: 10,
                actualBoundingBoxDescent: 3,
            }) as TextMetrics;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                scrollView([
                    node('group', { x: 200 }, [node('text', { text: 'Overhang' })]),
                    node('group', { x: 200 }, [
                        node('text', { text: 'Aligned', textAlign: 'right' }),
                    ]),
                ]),
            ],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(ctx.fillText).toHaveBeenCalledTimes(2);
    });

    it('keeps transformed descendants and groups with inherited effects', () => {
        const { ctx } = context();
        const root = new SceneNode('root');
        root.syncChildren(
            [
                scrollView([
                    node('group', { x: 200, rotation: Math.PI / 2 }, [
                        node('text', { y: 150, text: 'Visible' }),
                    ]),
                    node('group', { x: 200 }, [node('text', { text: 'Offscreen' })]),
                ]),
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.render(ctx, root);
        expect(ctx.fillText).toHaveBeenCalledOnce();
        ctx.shadowBlur = 20;
        renderer.render(ctx, root);
        expect(ctx.fillText).toHaveBeenCalledTimes(3);
    });

    it('rechecks mutable option labels on explicit redraw and falls back without ink metrics', () => {
        const { ctx } = context();
        const options = ['Away'];
        const root = new SceneNode('root');
        root.syncChildren(
            [scrollView([node('group', { x: 200 }, [node('checkbox', { options })])])],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.render(ctx, root);
        expect(ctx.fillText).not.toHaveBeenCalled();
        options[0] = 'Visible';
        ctx.measureText = () =>
            ({
                width: 10,
                actualBoundingBoxLeft: 150,
                actualBoundingBoxRight: 10,
                actualBoundingBoxAscent: 10,
                actualBoundingBoxDescent: 3,
            }) as TextMetrics;
        root.markDirty();
        renderer.render(ctx, root);
        expect(ctx.fillText).toHaveBeenCalledOnce();
        ctx.measureText = () => ({ width: 10 }) as TextMetrics;
        root.markDirty();
        renderer.render(ctx, root);
        expect(ctx.fillText).toHaveBeenCalledTimes(2);
    });

    it('uses the ScrollView bounds even for nodes still inside the Canvas', () => {
        const { ctx, fill } = context();
        const root = new SceneNode('root');
        root.syncChildren(
            [
                scrollView(
                    [
                        node('rect', { x: 35, width: 10, height: 10 }),
                        node('rect', { x: 25, width: 10, height: 10 }),
                    ],
                    { x: 10, y: 10, width: 30, height: 30 },
                ),
            ],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(fill).toHaveBeenCalledOnce();
    });

    it('uses the transformed ScrollView bounds', () => {
        const { ctx, fill } = context();
        const root = new SceneNode('root');
        root.syncChildren(
            [
                scrollView(
                    [
                        node('rect', { x: 5, y: 5, width: 5, height: 5 }),
                        node('rect', { x: 40, y: 5, width: 5, height: 5 }),
                    ],
                    { x: 70, y: 20, width: 30, height: 30, rotation: Math.PI / 2 },
                ),
            ],
            () => {},
        );
        new CanvasRenderer().render(ctx, root);
        expect(fill).toHaveBeenCalledOnce();
    });

    it('intersects nested viewports and reevaluates nodes when they scroll into view', () => {
        const { ctx, fill } = context();
        const root = new SceneNode('root');
        root.syncChildren(
            [
                scrollView([
                    scrollView(
                        [
                            node('rect', { x: 30, width: 5, height: 5 }),
                            node('rect', { x: 10, width: 5, height: 5 }),
                        ],
                        { x: 80 },
                    ),
                ]),
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.render(ctx, root);
        expect(fill).toHaveBeenCalledOnce();
        root.children[0].children[0].children[0].setProps({ x: 5 });
        renderer.render(ctx, root);
        expect(fill).toHaveBeenCalledTimes(3);
    });

    it('updates dropdown overlay traversal after a dropdown opens and closes', () => {
        const { ctx } = context();
        const root = new SceneNode('root');
        root.syncChildren([node('dropdown', { options: ['one'] })], () => {});
        const dropdown = root.children[0];
        const renderer = new CanvasRenderer();
        renderer.render(ctx, root);
        expect(ctx.strokeRect).not.toHaveBeenCalled();
        dropdown.setProps({ open: true });
        renderer.render(ctx, root);
        expect(ctx.strokeRect).toHaveBeenCalledOnce();
        dropdown.setProps({ open: false });
        renderer.render(ctx, root);
        expect(ctx.strokeRect).toHaveBeenCalledOnce();
    });
});
