import React from 'react';
import { h } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { CanvasEngine } from '../../engine';
import { compileChildren, Rect, ScrollView } from '../../react/components';
import { compileVueChildren } from '../../vue/compile';
import { gridScrollbarMetrics } from '../vnodes';
import { drawVerticalScrollbar, scrollbarThumbVisual } from '../../components/Scrollbar';
import { createUniTouchScroll } from '../../uniapp/touch-scroll';
import { createWebTouch } from '../../web/touch';
import { uniScrollRegions } from '../../uniapp/scroll-regions';
import { paint } from '../../components/draw-utils';
import { Rect as VueRect, ScrollView as VueScrollView } from '../../vue/components';
import type {
    AccessibilitySnapshot,
    CanvasPointerEvent,
    InputEvents,
    InputLayout,
    VNode,
    WebInputBridge,
} from '../../types';

function node(
    type: VNode['type'],
    props: Record<string, unknown> = {},
    children: VNode[] = [],
): VNode {
    return { type, key: null, props, children };
}

function setup(scheduler: ConstructorParameters<typeof CanvasEngine>[6] = {}) {
    const layouts = new Map<string, InputLayout>();
    const events = new Map<string, InputEvents>();
    let snapshot: AccessibilitySnapshot = { controls: [], order: [] };
    const bridge: WebInputBridge = {
        mount: (_id, props, layout, handlers) => {
            layouts.set(props.placeholder ?? '', layout);
            events.set(props.placeholder ?? '', handlers);
            return () => {};
        },
        update: vi.fn((_id, props, layout) => {
            layouts.set(props.placeholder ?? '', layout);
        }),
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
    const engine = new CanvasEngine(
        { canvas } as CanvasRenderingContext2D,
        bridge,
        undefined,
        1,
        undefined,
        false,
        scheduler,
    );
    engine.setAccessibilityEnabled(true);
    const wheel = (x: number, y: number, deltaY: number) => {
        const preventDefault = vi.fn();
        engine.wheel({ currentTarget: canvas, clientX: x, clientY: y, deltaY, preventDefault });
        return preventDefault;
    };
    const pointer = (x: number, y: number) =>
        ({
            currentTarget: canvas,
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        }) as unknown as CanvasPointerEvent;
    const click = (x: number, y: number) => {
        const event = pointer(x, y);
        engine.pointerDown(event);
        engine.pointerUp(event);
    };
    const drag = (x: number, fromY: number, toY: number) => {
        engine.pointerDown(pointer(x, fromY));
        engine.pointerMove(pointer(x, toY));
        engine.pointerUp(pointer(x, toY));
    };
    return {
        engine,
        layouts,
        events,
        snapshot: () => snapshot,
        wheel,
        click,
        drag,
        pointer,
        bridge,
    };
}

describe('ScrollView', () => {
    it.each(['scrollView', 'grid', 'table', 'menu'] as const)(
        'instantly enlarges the %s scrollbar while an enabled touch holds its thumb',
        (type) => {
            let frame: FrameRequestCallback | undefined;
            const { engine, pointer } = setup({
                requestAnimationFrame: (callback) => {
                    frame = callback;
                    return 1;
                },
                cancelAnimationFrame: vi.fn(),
            });
            vi.spyOn(engine, 'render').mockImplementation(() => {});
            const rows = Array.from({ length: 6 }, (_, index) => ({
                key: String(index),
                label: String(index),
            }));
            const tree = () => [
                type === 'grid'
                    ? node(
                          'grid',
                          { columns: 1, width: 200, height: 80, cellWidth: 200, cellHeight: 40 },
                          rows.map(() => node('rect')),
                      )
                    : type === 'table'
                      ? node('table', {
                            width: 200,
                            height: 120,
                            columns: [{ key: 'label', title: 'Label', width: 200 }],
                            rows,
                        })
                      : type === 'menu'
                        ? node('menu', { width: 200, height: 80, itemHeight: 40, items: rows })
                        : node('scrollView', { width: 200, height: 80, contentHeight: 240 }),
            ];
            engine.update(tree());
            const scrollNode =
                type === 'table' ? engine.scene.children[0].children[1] : engine.scene.children[0];
            const y = type === 'table' ? 48 : 8;
            const touch = (atY: number) => ({
                ...pointer(197, atY),
                pointerType: 'touch',
                touchDragEnabled: true,
            });
            const step = (time: number) => {
                if (!frame) throw new Error('Missing animation frame.');
                frame(time);
            };
            const webTouch = createWebTouch(engine);
            engine.start();
            step(0);
            webTouch.down(touch(y));
            expect(scrollNode.props._scrollbarDragProgress).toBe(1);
            engine.update(tree());
            expect(scrollNode.props._scrollbarDragProgress).toBe(1);
            webTouch.move(touch(y + 15));
            expect(
                Number(
                    type === 'menu' ? scrollNode.props._menuScrollTop : scrollNode.props._scrollTop,
                ),
            ).toBeGreaterThan(0);
            webTouch.up(touch(y + 15), true);
            expect(scrollNode.props._scrollbarDragProgress).toBe(0);
            engine.destroy();
        },
    );

    it('does not expand the thumb for mouse or disabled touch gestures', () => {
        let frame: FrameRequestCallback | undefined;
        const { engine, pointer } = setup({
            requestAnimationFrame: (callback) => {
                frame = callback;
                return 1;
            },
            cancelAnimationFrame: vi.fn(),
        });
        vi.spyOn(engine, 'render').mockImplementation(() => {});
        engine.update([node('scrollView', { width: 200, height: 80, contentHeight: 240 })]);
        engine.start();
        if (!frame) throw new Error('Missing animation frame.');
        frame(0);
        const thumb = engine.scene.children[0];
        const mouse = pointer(197, 8);
        engine.pointerDown(mouse);
        frame(16);
        expect(thumb.props._scrollbarDragProgress).toBeUndefined();
        engine.pointerUp(mouse);
        const touch = { ...mouse, pointerType: 'touch', touchDragEnabled: false };
        engine.pointerDown(touch);
        frame(32);
        expect(thumb.props._scrollbarDragProgress).toBeUndefined();
        engine.pointerUp(touch);
        engine.setReducedMotion(true);
        const enabledTouch = { ...touch, touchDragEnabled: true };
        engine.pointerDown(enabledTouch);
        frame(48);
        expect(thumb.props._scrollbarDragProgress).toBe(1);
        engine.pointerUp({ ...enabledTouch, pointerId: 2 }, true);
        frame(64);
        expect(thumb.props._scrollbarDragProgress).toBe(1);
        engine.pointerUp(enabledTouch, true);
        frame(80);
        expect(thumb.props._scrollbarDragProgress).toBe(0);
        engine.update([
            node('menu', {
                width: 200,
                height: 80,
                itemHeight: 40,
                items: Array.from({ length: 6 }, (_, index) => ({
                    key: String(index),
                    label: String(index),
                })),
            }),
        ]);
        engine.pointerDown({ ...enabledTouch, clientY: 60 });
        frame(96);
        expect(engine.scene.children[0].props._scrollbarDragProgress).toBeUndefined();
        engine.pointerUp({ ...enabledTouch, clientY: 60 });
        engine.destroy();
    });

    it('expands only the thumb around its center, including at either end', () => {
        const props = { scrollbarWidth: 12, scrollbarThumbInset: 1 };
        const top = gridScrollbarMetrics({
            width: 200,
            height: 100,
            _gridContentHeight: 400,
            ...props,
        });
        const normal = scrollbarThumbVisual(top, props);
        const enlarged = scrollbarThumbVisual(top, props, 1);
        expect(normal.width).toBe(10);
        expect(normal.height).toBe(25);
        expect(enlarged.width).toBe(40);
        expect(enlarged.height).toBe(56);
        expect(enlarged.radius).toBe(20);
        const halfway = scrollbarThumbVisual(top, props, 0.5);
        expect(halfway.width).toBe(25);
        expect(halfway.height).toBe(40.5);
        expect(enlarged.x + enlarged.width / 2).toBe(normal.x + normal.width / 2);
        expect(enlarged.y + enlarged.height / 2).toBe(normal.y + normal.height / 2);
        const bottom = scrollbarThumbVisual({ ...top, thumbY: top.trackRange }, props, 1);
        expect(bottom.y + bottom.height / 2).toBe(top.trackRange + top.thumbHeight / 2);
        const small = scrollbarThumbVisual(
            gridScrollbarMetrics({ width: 20, height: 30, _gridContentHeight: 120 }),
            {},
            1,
        );
        expect(small.width).toBe(20);
        expect(small.height).toBe(30);
        expect(small.x + small.width / 2).toBe(17);
        expect(small.y + small.height / 2).toBe(9);

        const context = {
            canvas: {},
            fillRect: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        drawVerticalScrollbar(context, props, top, '#eee', '#888', undefined, undefined, 1);
        expect(context.fillRect).toHaveBeenNthCalledWith(1, top.trackX, 0, top.trackWidth, 100);
        expect(context.fillRect).toHaveBeenNthCalledWith(
            2,
            enlarged.x,
            enlarged.y,
            enlarged.width,
            enlarged.height,
        );
    });

    it('animates all scrollable components for the specified duration and clamps the target', () => {
        let frame: FrameRequestCallback | undefined;
        const { engine } = setup({
            requestAnimationFrame: (callback) => {
                frame = callback;
                return 1;
            },
            cancelAnimationFrame: vi.fn(),
        });
        vi.spyOn(engine, 'render').mockImplementation(() => {});
        const duration = { scrollTop: 999, scrollDuration: 200 };
        engine.update([
            node('scrollView', { width: 100, height: 80, contentHeight: 240, ...duration }),
            node(
                'grid',
                { columns: 1, width: 100, height: 80, cellWidth: 100, cellHeight: 40, ...duration },
                Array.from({ length: 6 }, () => node('rect')),
            ),
            node('table', {
                width: 100,
                height: 120,
                columns: [{ key: 'name', title: 'Name', width: 100 }],
                rows: Array.from({ length: 6 }, (_, index) => ({ key: String(index) })),
                ...duration,
            }),
            node('menu', {
                width: 100,
                height: 80,
                itemHeight: 40,
                items: Array.from({ length: 6 }, (_, index) => ({
                    key: String(index),
                    label: String(index),
                })),
                ...duration,
            }),
        ]);
        const positions = () => [
            engine.scene.children[0].props._scrollTop,
            engine.scene.children[1].props._scrollTop,
            engine.scene.children[2].children[1].props._scrollTop,
            engine.scene.children[3].props._menuScrollTop,
        ];
        const step = (time: number) => {
            if (!frame) throw new Error('Missing animation frame.');
            frame(time);
        };
        expect(positions()).toEqual([0, 0, 0, 0]);
        engine.start();
        step(0);
        step(100);
        expect(positions()).toEqual([80, 80, 80, 80]);
        step(200);
        expect(positions()).toEqual([160, 160, 160, 160]);
        engine.destroy();
    });

    it('finishes an animation despite manual scrolling and retargets from the current position', () => {
        let frame: FrameRequestCallback | undefined;
        const { engine, wheel } = setup({
            requestAnimationFrame: (callback) => {
                frame = callback;
                return 1;
            },
            cancelAnimationFrame: vi.fn(),
        });
        vi.spyOn(engine, 'render').mockImplementation(() => {});
        const props = {
            width: 200,
            height: 100,
            contentHeight: 300,
            scrollTop: 160,
            scrollDuration: 200,
            onScroll: vi.fn(),
        };
        engine.update([node('scrollView', props)]);
        engine.start();
        const step = (time: number) => {
            if (!frame) throw new Error('Missing animation frame.');
            frame(time);
        };
        step(0);
        step(100);
        expect(engine.scene.children[0].props._scrollTop).toBe(80);
        wheel(30, 30, 20);
        expect(engine.scene.children[0].props._scrollTop).toBe(80);
        engine.update([node('scrollView', props)]);
        engine.update([node('scrollView', { ...props, scrollTop: 20 })]);
        step(200);
        expect(engine.scene.children[0].props._scrollTop).toBe(50);
        step(300);
        expect(engine.scene.children[0].props._scrollTop).toBe(20);
        expect(props.onScroll).not.toHaveBeenCalled();
        wheel(30, 30, 20);
        expect(engine.scene.children[0].props._scrollTop).toBe(40);
        engine.update([node('scrollView', { ...props, scrollTop: 20, scrollDuration: 400 })]);
        step(400);
        expect(engine.scene.children[0].props._scrollTop).toBe(40);
        expect(() => engine.update([node('scrollView', { ...props, scrollDuration: -1 })])).toThrow(
            'ScrollView scrollDuration',
        );
        engine.destroy();
    });

    it('animates to the measured content boundary with a hidden scrollbar', () => {
        let frame: FrameRequestCallback | undefined;
        const { engine } = setup({
            requestAnimationFrame: (callback) => {
                frame = callback;
                return 1;
            },
            cancelAnimationFrame: vi.fn(),
        });
        vi.spyOn(engine, 'render').mockImplementation(() => {});
        engine.update([
            node(
                'scrollView',
                {
                    width: 200,
                    height: 100,
                    scrollTop: 999,
                    scrollDuration: 200,
                    showScrollbar: false,
                },
                [node('rect', { y: 200, width: 20, height: 50 })],
            ),
        ]);
        engine.start();
        const step = (time: number) => {
            if (!frame) throw new Error('Missing animation frame.');
            frame(time);
        };
        step(0);
        step(100);
        expect(engine.scene.children[0].props._scrollTop).toBe(75);
        step(200);
        expect(engine.scene.children[0].props._scrollTop).toBe(150);
        engine.destroy();
    });

    it('jumps when scrollTop changes without preventing later user scrolling', () => {
        const { engine, wheel } = setup();
        const onScroll = vi.fn();
        const props = { width: 200, height: 100, contentHeight: 300, scrollTop: 70, onScroll };
        engine.update([node('scrollView', props)]);
        expect(engine.scene.children[0].props._scrollTop).toBe(70);
        expect(onScroll).not.toHaveBeenCalled();
        wheel(30, 30, 20);
        expect(engine.scene.children[0].props._scrollTop).toBe(90);
        engine.update([node('scrollView', props)]);
        expect(engine.scene.children[0].props._scrollTop).toBe(90);
        engine.update([node('scrollView', { ...props, scrollTop: 500 })]);
        expect(engine.scene.children[0].props._scrollTop).toBe(200);
        engine.update([]);
        engine.update([node('scrollView', props)]);
        expect(engine.scene.children[0].props._scrollTop).toBe(70);
        expect(() => engine.update([node('scrollView', { ...props, scrollTop: NaN })])).toThrow(
            'ScrollView scrollTop',
        );
        engine.destroy();
    });

    it('applies the requested position after automatic content measurement', () => {
        const { engine } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 100, scrollTop: 150 }, [
                node('rect', { y: 200, width: 20, height: 50 }),
            ]),
        ]);
        expect(engine.scene.children[0].props._scrollTop).toBe(150);
        expect(engine.scene.children[0].children[0].props.y).toBe(50);
        engine.destroy();
    });

    it('disables web touch scrollbar dragging without affecting mouse dragging', () => {
        const { engine, pointer } = setup();
        engine.update([node('scrollView', { width: 200, height: 100, contentHeight: 300 })]);
        const touch = (y: number) => ({
            ...pointer(197, y),
            pointerType: 'touch',
            touchDragEnabled: false,
        });
        engine.pointerDown(touch(10));
        engine.pointerMove(touch(50));
        engine.pointerUp(touch(50));
        expect(engine.scene.children[0].props._scrollTop).toBe(0);

        engine.pointerDown(pointer(197, 10));
        engine.pointerMove(pointer(197, 50));
        engine.pointerUp(pointer(197, 50));
        expect(engine.scene.children[0].props._scrollTop).toBeGreaterThan(0);
    });

    it.each([
        ['uni-app', (engine: CanvasEngine) => createUniTouchScroll(() => engine)],
        ['web', (engine: CanvasEngine) => createWebTouch(engine)],
    ])(
        '%s touch-scrolls content without activating a button, while preserving taps',
        (_platform, createTouch) => {
            const { engine, pointer } = setup();
            const onClick = vi.fn();
            const onScroll = vi.fn();
            engine.update([
                node('scrollView', { width: 200, height: 100, contentHeight: 300, onScroll }, [
                    node('button', { width: 120, height: 40, y: 30, text: 'Open', onClick }),
                ]),
            ]);
            const touch = createTouch(engine);
            const event = (x: number, y: number) => ({ ...pointer(x, y), pointerType: 'touch' });
            touch.down(event(20, 60));
            touch.move(event(20, 35));
            touch.up(event(20, 35));
            expect(engine.scene.children[0].props._scrollTop).toBe(25);
            expect(onScroll).toHaveBeenCalledWith(25);
            expect(onClick).not.toHaveBeenCalled();

            touch.down(event(20, 25));
            touch.up(event(20, 25));
            expect(onClick).toHaveBeenCalledOnce();
        },
    );

    it.each([
        ['uni-app', (engine: CanvasEngine) => createUniTouchScroll(() => engine)],
        ['web', (engine: CanvasEngine) => createWebTouch(engine)],
    ])(
        '%s keeps sliders and scrollbar drags responsive and cancels pending taps',
        (_platform, createTouch) => {
            const { engine, pointer } = setup();
            const onChange = vi.fn();
            const onClick = vi.fn();
            engine.update([
                node('scrollView', { width: 200, height: 100, contentHeight: 300 }, [
                    node('slider', { x: 10, y: 10, width: 120, value: 0, onChange }),
                    node('button', { x: 10, y: 55, width: 120, text: 'Open', onClick }),
                ]),
            ]);
            const touch = createTouch(engine);
            const event = (x: number, y: number) => ({ ...pointer(x, y), pointerType: 'touch' });
            touch.down(event(25, 20));
            touch.move(event(100, 20));
            touch.up(event(100, 20));
            expect(onChange).toHaveBeenCalled();
            expect(engine.scene.children[0].props._scrollTop).toBe(0);

            touch.down(event(20, 70));
            touch.up(event(20, 70), true);
            expect(onClick).not.toHaveBeenCalled();

            touch.down(event(197, 10));
            touch.move(event(197, 50));
            touch.up(event(197, 50));
            expect(engine.scene.children[0].props._scrollTop).toBeGreaterThan(0);
        },
    );

    it.each([
        ['uni-app', (engine: CanvasEngine) => createUniTouchScroll(() => engine)],
        ['web', (engine: CanvasEngine) => createWebTouch(engine)],
    ])(
        '%s touch-scrolls virtual grids and hidden-scrollbar views, bubbling at nested bounds',
        (_platform, createTouch) => {
            const { engine, pointer } = setup();
            engine.update([
                node(
                    'scrollView',
                    { width: 200, height: 100, contentHeight: 300, showScrollbar: false },
                    [node('scrollView', { width: 150, height: 80, contentHeight: 120 })],
                ),
            ]);
            const touch = createTouch(engine);
            const event = (x: number, y: number) => ({ ...pointer(x, y), pointerType: 'touch' });
            touch.down(event(20, 70));
            touch.move(event(20, 20));
            expect(engine.scene.children[0].children[0].props._scrollTop).toBe(40);
            touch.move(event(20, 0));
            touch.up(event(20, 0));
            expect(engine.scene.children[0].props._scrollTop).toBe(20);

            engine.update([
                node(
                    'grid',
                    { width: 200, height: 100, columns: 1, cellHeight: 40, virtual: true },
                    [
                        ...Array.from({ length: 20 }, (_, index) =>
                            node('gridItem', { key: index }, [
                                node('rect', { width: 20, height: 20 }),
                            ]),
                        ),
                    ],
                ),
            ]);
            touch.down(event(20, 70));
            touch.move(event(20, 20));
            touch.up(event(20, 20));
            expect(engine.scene.children[0].props._scrollTop).toBe(50);
        },
    );

    it('keeps the original scroll target when another scroll view moves under the finger', () => {
        const { engine, pointer } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 100, contentHeight: 300 }, [
                node('scrollView', { y: 100, width: 150, height: 60, contentHeight: 180 }),
            ]),
        ]);
        const touch = createUniTouchScroll(() => engine);
        const event = (y: number) => ({ ...pointer(20, y), pointerType: 'touch' });
        touch.down(event(70));
        touch.move(event(30));
        touch.move(event(10));
        touch.up(event(10));
        expect(engine.scene.children[0].props._scrollTop).toBe(60);
        expect(engine.scene.children[0].children[0].props._scrollTop).toBe(0);
    });

    it('scrolls a multi-column virtual grid like the mini-program demo', () => {
        const { engine, pointer } = setup();
        const item = (index: number, columnSpan = 1): VNode => ({
            ...node('gridItem', { columnSpan, backgroundColor: '#ddd' }, [
                node('rect', { width: 80, height: 40 }),
                node('text', { y: 6, text: `Item ${index}` }),
            ]),
            key: String(index),
        });
        engine.update([
            node(
                'grid',
                {
                    x: 16,
                    y: 20,
                    width: 288,
                    height: 168,
                    columns: 3,
                    cellHeight: 150,
                    gap: 8,
                    virtual: true,
                },
                [item(0, 2), ...Array.from({ length: 1001 }, (_, index) => item(index + 1))],
            ),
        ]);
        const touch = createUniTouchScroll(() => engine);
        const event = (y: number) => ({ ...pointer(36, y), pointerType: 'touch' });
        touch.down(event(150));
        touch.move(event(120));
        touch.move(event(70));
        touch.up(event(70));
        expect(engine.scene.children[0].props._scrollTop).toBe(80);
        expect(uniScrollRegions(engine.scene)).toMatchObject([
            { layout: { width: 288, height: 168, transform: [1, 0, 0, 1, 16, 20] } },
        ]);
    });

    it('clips nested mini-program scroll regions and excludes non-scrollable views', () => {
        const { engine } = setup();
        engine.update([
            node('scrollView', { x: 10, y: 20, width: 100, height: 100, contentHeight: 300 }, [
                node('scrollView', { x: 20, y: 70, width: 80, height: 80, contentHeight: 200 }),
                node('scrollView', { x: 0, y: 0, width: 20, height: 20, contentHeight: 20 }),
            ]),
        ]);
        const regions = uniScrollRegions(engine.scene);
        expect(regions).toHaveLength(2);
        expect(regions[0].layout.transform).toEqual([1, 0, 0, 1, 10, 20]);
        expect(regions[1].layout.clipPath).toBeTruthy();
    });

    it('creates serializable scrollbar gradients from paint props', () => {
        const gradient = { addColorStop: vi.fn() };
        const context = {
            createLinearGradient: vi.fn(() => gradient),
        } as unknown as CanvasRenderingContext2D;
        expect(
            paint(
                context,
                {
                    type: 'linear',
                    direction: 'horizontal',
                    stops: [
                        { offset: 0, color: '#1677ff' },
                        { offset: 1, color: '#69b1ff' },
                    ],
                },
                10,
                20,
                8,
                100,
                '#000',
            ),
        ).toBe(gradient);
        expect(context.createLinearGradient).toHaveBeenCalledWith(10, 20, 18, 20);
        expect(gradient.addColorStop).toHaveBeenCalledTimes(2);
        expect(paint(context, { type: 'linear', stops: [] }, 0, 0, 1, 1, '#fallback')).toBe(
            '#fallback',
        );
    });

    it('derives scrollbar geometry and hit metrics from style props', () => {
        const props = {
            width: 200,
            height: 100,
            _gridWidth: 200,
            _gridContentHeight: 400,
            _scrollTop: 150,
            scrollbarWidth: 12,
            scrollbarThumbMinHeight: 30,
        };
        expect(gridScrollbarMetrics(props)).toMatchObject({
            width: 200,
            height: 100,
            maxScroll: 300,
            thumbHeight: 30,
            trackX: 188,
            trackWidth: 12,
            thumbY: 35,
        });
        expect(gridScrollbarMetrics({ ...props, showScrollbar: false })).toMatchObject({
            maxScroll: 0,
            trackWidth: 0,
            trackX: 200,
        });
    });

    it('measures visible nested and transformed geometry using actual component dimensions', () => {
        const { engine } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 100 }, [
                node('rect', { y: 160 }),
                node('circle', { y: 220 }),
                node('group', { y: 100, rotation: Math.PI / 2 }, [
                    node('rect', { x: 20, width: 30, height: 20 }),
                ]),
                node('rect', { y: 500, visible: false }),
            ]),
        ]);
        expect(engine.scene.children[0].props._gridContentHeight).toBe(230);
        engine.update([
            node('scrollView', { width: 200, height: 100 }, [
                node('group', { y: 100, rotation: Math.PI / 2 }, [
                    node('rect', { x: 20, width: 30, height: 20 }),
                ]),
            ]),
        ]);
        expect(engine.scene.children[0].props._gridContentHeight).toBeCloseTo(150);
    });

    it('scrolls and clamps on updates while clipping and repositioning controls', () => {
        const { engine, layouts, wheel, click } = setup();
        const onScroll = vi.fn();
        const onClick = vi.fn();
        const tree = (y: number) => [
            node('scrollView', { width: 200, height: 100, onScroll }, [
                node('button', { y: 110, text: 'Click', onClick }),
                node('input', { y, placeholder: 'Name' }),
            ]),
        ];
        engine.update(tree(130));
        expect(layouts.get('Name')?.visible).toBe(false);
        expect(wheel(20, 20, 100)).toHaveBeenCalledOnce();
        const view = engine.scene.children[0];
        expect(view.props._scrollTop).toBeCloseTo(64.9);
        expect(onScroll).toHaveBeenCalledWith(expect.closeTo(64.9));
        expect(layouts.get('Name')?.visible).toBe(true);
        expect(layouts.get('Name')?.transform[5]).toBeCloseTo(65.1);
        expect(layouts.get('Name')?.clipPath).toBeUndefined();
        click(20, 50);
        expect(onClick).toHaveBeenCalledOnce();
        click(20, 120);
        expect(onClick).toHaveBeenCalledOnce();
        engine.update(tree(90));
        expect(view.props._scrollTop).toBe(50);
        expect(layouts.get('Name')?.transform[5]).toBe(40);
    });

    it('clips partially visible input overlays and keyboard controls', () => {
        const { engine, layouts, snapshot, wheel } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 100 }, [
                node('input', { y: 90, placeholder: 'Partial' }),
                node('rect', { y: 160 }),
            ]),
        ]);
        expect(layouts.get('Partial')?.visible).toBe(true);
        expect(layouts.get('Partial')?.clipPath).toContain('10px');
        const scroll = snapshot().controls.find((control) => control.label === 'Scroll view');
        expect(scroll).toMatchObject({ kind: 'slider', vertical: true, max: 100 });
        scroll?.keyDown?.('ArrowDown');
        expect(engine.scene.children[0].props._scrollTop).toBe(40);
        expect(layouts.get('Partial')?.transform[5]).toBe(50);
        wheel(20, 20, 100);
        expect(layouts.get('Partial')?.clipPath).toContain('10px');
    });

    it('updates inputs entering or leaving the viewport without updating still-hidden inputs', () => {
        const { engine, layouts, events, wheel, bridge } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 100, contentHeight: 800 }, [
                node('input', { y: 10, placeholder: 'First' }),
                node('input', { y: 160, placeholder: 'Next' }),
                node('input', { y: 600, placeholder: 'Far' }),
            ]),
        ]);
        events.get('First')?.input('saved', 5);
        const update = vi.mocked(bridge.update);
        update.mockClear();
        wheel(20, 20, 100);
        expect(update.mock.calls.map(([, props]) => props.placeholder)).toEqual(['First', 'Next']);
        expect(layouts.get('First')?.visible).toBe(false);
        expect(layouts.get('Next')?.visible).toBe(true);
        expect(layouts.get('Next')?.transform[5]).toBe(60);

        update.mockClear();
        wheel(20, 20, 100);
        expect(update.mock.calls.map(([, props]) => props.placeholder)).toEqual(['Next']);
        expect(layouts.get('Next')?.visible).toBe(false);

        update.mockClear();
        wheel(20, 20, -200);
        expect(update.mock.calls.map(([, props]) => props.placeholder)).toEqual(['First']);
        expect(update.mock.calls[0][1].value).toBe('saved');
        expect(layouts.get('First')?.visible).toBe(true);
        expect(engine.scene.children[0].children).toHaveLength(3);

        update.mockClear();
        wheel(20, 20, 600);
        expect(layouts.get('Far')?.visible).toBe(true);
        expect(layouts.get('Far')?.transform[5]).toBe(0);
        expect(update.mock.calls.map(([, props]) => props.placeholder)).toContain('Far');
    });

    it('combines scroll and dialog clipping for partially visible inputs', () => {
        const { engine, layouts, wheel } = setup();
        engine.update([
            node('dialog', { open: true, width: 200, height: 200 }, [
                node('scrollView', { width: 150, height: 80 }, [
                    node('input', { y: 70, placeholder: 'In dialog' }),
                ]),
            ]),
        ]);
        expect(layouts.get('In dialog')?.visible).toBe(true);
        expect(layouts.get('In dialog')?.clipPath).toContain('10px');
        wheel(130, 120, 100);
        expect(layouts.get('In dialog')?.visible).toBe(true);
        expect(layouts.get('In dialog')?.transform[5]).toBeCloseTo(103.1);
        expect(layouts.get('In dialog')?.clipPath).toContain('150px');
    });

    it('honors manual content height and bubbles scrolling at nested boundaries', () => {
        const { engine, wheel } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 100, contentHeight: 300 }, [
                node('scrollView', { width: 150, height: 80, contentHeight: 120 }),
            ]),
        ]);
        const outer = engine.scene.children[0];
        const inner = outer.children[0];
        wheel(20, 20, 100);
        expect(inner.props._scrollTop).toBe(40);
        expect(outer.props._scrollTop).toBe(0);
        wheel(20, 20, 30);
        expect(outer.props._scrollTop).toBe(30);
        engine.update([]);
        engine.update([node('scrollView', { width: 200, height: 100, contentHeight: 300 })]);
        expect(engine.scene.children[0].props._scrollTop).toBe(0);
    });

    it('drags the scrollbar and updates content height when an uncontrolled upload changes', () => {
        const { engine, bridge, drag, click, pointer } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 100 }, [
                node('upload', { y: 120, width: 160 }),
            ]),
        ]);
        const view = engine.scene.children[0];
        expect(view.props._gridContentHeight).toBe(160);
        engine.pointerDown(pointer(197, 10));
        expect(engine.isScrollbarDragging(1)).toBe(true);
        expect(engine.isScrollbarDragging(2)).toBe(false);
        engine.pointerMove(pointer(197, 30));
        engine.pointerUp(pointer(197, 30));
        expect(engine.isScrollbarDragging(1)).toBe(false);
        expect(view.props._scrollTop).toBeGreaterThan(0);
        drag(197, 40, 100);
        click(20, 70);
        const pick = vi.mocked(bridge.pickFiles);
        pick.mock.calls[0][2]([new File(['ok'], 'one.txt', { type: 'text/plain' })]);
        expect(view.props._gridContentHeight).toBe(188);
    });

    it('does not accept scrollbar dragging when the scrollbar is hidden', () => {
        const { engine, pointer, wheel } = setup();
        engine.update([
            node(
                'scrollView',
                { width: 200, height: 100, contentHeight: 300, showScrollbar: false },
                [],
            ),
        ]);
        engine.pointerDown(pointer(197, 50));
        expect(engine.isScrollbarDragging(1)).toBe(false);
        wheel(20, 50, 100);
        expect(engine.scene.children[0].props._scrollTop).toBeGreaterThan(0);
    });

    it('keeps form input positions consistent after clamping on content changes', () => {
        const { engine, layouts, wheel } = setup();
        const tree = (y: number) => [
            node('scrollView', { width: 200, height: 100 }, [
                node('input', { y, placeholder: 'Direct' }),
                node('form', {}, [
                    node('formItem', { name: 'email', y: 50 }, [
                        node('input', { placeholder: 'Form input' }),
                    ]),
                ]),
            ]),
        ];
        engine.update(tree(200));
        wheel(20, 20, 300);
        engine.update(tree(100));
        const view = engine.scene.children[0];
        expect(view.props._scrollTop).toBeCloseTo(34.9);
        expect(view.children[0].props.y).toBeCloseTo(65.1);
        expect(layouts.get('Direct')?.transform[5]).toBeCloseTo(65.1);
        expect(layouts.get('Form input')?.transform[5]).toBeCloseTo(15.1);
    });

    it('measures keyed frame transforms in content coordinates', () => {
        const { engine, wheel } = setup();
        const moving = { ...node('rect', { y: 0 }), key: 'moving' };
        const tree = [node('scrollView', { width: 200, height: 100 }, [moving])];
        engine.update(tree);
        engine.setNodeTransform('moving', { y: 200 });
        engine.update(tree);
        const view = engine.scene.children[0];
        expect(view.props._gridContentHeight).toBe(240);
        wheel(20, 20, 100);
        expect(view.children[0].props.y).toBe(100);
        engine.setNodeTransform('moving', { y: 250 });
        engine.update(tree);
        expect(view.children[0].props.y).toBe(150);
        expect(view.props._gridContentHeight).toBe(290);
        engine.clearNodeTransform('moving');
        expect(view.children[0].props.y).toBe(0);
        expect(view.props._scrollTop).toBe(0);
    });

    it('updates input overlays when a frame moves them within a fixed content height', () => {
        const { engine, layouts } = setup();
        const input = { ...node('input', { y: 10, placeholder: 'Moving' }), key: 'moving' };
        engine.update([
            node('scrollView', { width: 200, height: 100, contentHeight: 300 }, [input]),
        ]);
        vi.spyOn(engine.renderer, 'render').mockImplementation(() => {});
        engine.setNodeTransform('moving', { y: 60 });
        engine.render();
        expect(layouts.get('Moving')?.transform[5]).toBe(60);
    });

    it('updates input overlays only when a transformed subtree contains an input', () => {
        const { engine, layouts, bridge } = setup();
        engine.update([
            node('scrollView', { width: 200, height: 100, contentHeight: 300 }, [
                { ...node('circle', { x: 10, y: 10 }), key: 'circle' },
                {
                    ...node('group', { y: 10 }, [node('input', { placeholder: 'Moving' })]),
                    key: 'group',
                },
            ]),
        ]);
        vi.spyOn(engine.renderer, 'render').mockImplementation(() => {});
        const update = vi.mocked(bridge.update);
        update.mockClear();
        engine.setNodeTransform('circle', { x: 30 });
        engine.render();
        expect(update).not.toHaveBeenCalled();

        engine.setNodeTransform('group', { y: 40 });
        engine.render();
        expect(update).toHaveBeenCalled();
        expect(layouts.get('Moving')?.transform[5]).toBe(40);
    });

    it('validates dimensions and compiles container children in React and Vue', () => {
        const { engine } = setup();
        expect(() => engine.update([node('scrollView', { width: 0, height: 100 })])).toThrow(
            'ScrollView width',
        );
        expect(() =>
            engine.update([node('scrollView', { width: 100, height: 100, contentHeight: -1 })]),
        ).toThrow('contentHeight');
        const react = compileChildren(
            React.createElement(ScrollView, { width: 100, height: 100 }, React.createElement(Rect)),
        );
        expect(react[0].children[0].type).toBe('rect');
        const vue = compileVueChildren(
            h(VueScrollView, { width: 100, height: 100, 'content-height': 300 }, () => [
                h(VueRect),
            ]),
        );
        expect(vue[0].props.contentHeight).toBe(300);
        expect(vue[0].children[0].type).toBe('rect');
    });
});
