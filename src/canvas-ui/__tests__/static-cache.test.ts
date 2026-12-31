import { describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import { CanvasEngine } from '../engine';
import { CanvasRenderer } from '../renderer';
import { SceneNode } from '../scene';
import { advanceVideos, syncVideos } from '../engine/videos';
import { nodeTransform } from '../engine/transform';
import { setWorkerThemeColors } from '../components/draw-utils';
import { EngineState } from '../engine/state';
import { registerCanvasImageProvider } from '../image-assets';
import { characterLayers, characterPose } from '../components/Character';
import { GlassSwitch, Slider, Switch, Table } from '../uniapp/components';
import { compileVueChildren } from '../uniapp/compile';
import { UniInputBridge } from '../uniapp/runtime';
import type { EngineCore } from '../engine/state';
import type {
    AccessibilitySnapshot,
    CanvasPointerEvent,
    InputEvents,
    VNode,
    WebInputBridge,
} from '../types';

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
            ellipse: vi.fn(),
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

function measureInk(text: string): TextMetrics {
    return {
        width: text.length * 8,
        actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: text.length * 8,
        actualBoundingBoxAscent: 8,
        actualBoundingBoxDescent: 8,
    } as TextMetrics;
}

describe('static layer cache', () => {
    it.each([false, true])('repaints characters (default body: %s)', (defaultBody) => {
        const { context } = makeContext();
        context.canvas.width = 1200;
        context.canvas.height = 900;
        const part = {
            src: 'character-part.png',
            x: 10,
            y: 20,
            width: 24,
            height: 36,
            pivotX: 12,
            pivotY: 4,
        };
        const parts = {
            head: part,
            body: defaultBody
                ? {
                      src: part.src,
                      width: part.width,
                      height: part.height,
                      pivotX: part.pivotX,
                      pivotY: part.pivotY,
                  }
                : part,
            backUpperArm: part,
            backLowerArm: part,
            frontUpperArm: part,
            frontLowerArm: part,
            backUpperLeg: part,
            backLowerLeg: part,
            frontUpperLeg: part,
            frontLowerLeg: part,
        };
        const weapons = {
            right: {
                src: 'sword.png',
                width: 28,
                height: 96,
                pivotX: 14,
                pivotY: 82,
                gripX: 12,
                gripY: 20,
                rotation: 0.5,
            },
        };
        const dispose = registerCanvasImageProvider(context, {
            get: () => ({}) as CanvasImageSource,
            subscribe: () => () => {},
        });
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'character',
                    key: 'character',
                    props: {
                        x: 100,
                        y: 100,
                        width: 180,
                        height: 150,
                        parts,
                        action: 'walk',
                        weapons,
                    },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        vi.mocked(context.clearRect).mockClear();

        root.children[0].setProps({ _characterTime: 100 });
        renderer.render(context, root);

        const stats = renderer.getLastRenderStats();
        expect(stats?.mode).toBe('partial');
        expect(stats!.paintPixels).toBeLessThan(1200 * 900 * 0.1);
        expect(vi.mocked(context.clearRect)).toHaveBeenCalledTimes(1);
        const [x, y, width, height] = vi.mocked(context.clearRect).mock.calls[0];
        expect(width).toBeLessThan(300);
        expect(height).toBeLessThan(250);
        const bodyLeft = 100 + (defaultBody ? 90 : 10) - part.pivotX;
        const bodyTop = 100 + (defaultBody ? 60 : 20) - part.pivotY;
        expect(x).toBeLessThanOrEqual(bodyLeft);
        expect(y).toBeLessThanOrEqual(bodyTop);
        expect(x + width).toBeGreaterThanOrEqual(bodyLeft + part.width);
        expect(y + height).toBeGreaterThanOrEqual(bodyTop + part.height);

        root.children[0].setProps({ combat: true });
        renderer.render(context, root);
        vi.mocked(context.clearRect).mockClear();
        root.children[0].setProps({ _characterTime: 200 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        const [clearX, clearY, clearWidth, clearHeight] = vi.mocked(context.clearRect).mock
            .calls[0];
        const weapon = characterLayers(
            parts,
            characterPose('walk', 200),
            weapons,
            'right',
            undefined,
            0,
            { width: 180, height: 150 },
            true,
            'walk',
        ).find((layer) => layer.part.src === 'sword.png')!;
        const expectInside = (
            layer: ReturnType<typeof characterLayers>[number],
            [left, top, width, height]: number[],
            facing: 'left' | 'right' = 'right',
        ) => {
            for (const [cornerX, cornerY] of [
                [0, 0],
                [layer.part.width, 0],
                [0, layer.part.height],
                [layer.part.width, layer.part.height],
            ]) {
                let point = { x: cornerX - layer.part.pivotX, y: cornerY - layer.part.pivotY };
                for (const step of [...layer.transforms].reverse()) {
                    point = {
                        x:
                            step.x +
                            point.x * Math.cos(step.rotation) -
                            point.y * Math.sin(step.rotation),
                        y:
                            step.y +
                            point.x * Math.sin(step.rotation) +
                            point.y * Math.cos(step.rotation),
                    };
                }
                const x = facing === 'left' ? 180 - point.x : point.x;
                expect(left).toBeLessThanOrEqual(100 + x);
                expect(top).toBeLessThanOrEqual(100 + point.y);
                expect(left + width).toBeGreaterThanOrEqual(100 + x);
                expect(top + height).toBeGreaterThanOrEqual(100 + point.y);
            }
        };
        expectInside(weapon, [clearX, clearY, clearWidth, clearHeight]);

        const animation = { action: 1, hand: 'right' as const, trigger: 1 };
        for (const facing of ['left', 'right'] as const) {
            root.children[0].setProps({
                action: 'idle',
                facing,
                animation,
                _characterAnimationTime: 100,
            });
            renderer.render(context, root);
            vi.mocked(context.clearRect).mockClear();
            root.children[0].setProps({ _characterAnimationTime: 190 });
            renderer.render(context, root);
            expect(renderer.getLastRenderStats()?.mode).toBe('partial');
            const swingBounds = vi.mocked(context.clearRect).mock.calls[0];
            for (const time of [100, 190]) {
                const layers = characterLayers(
                    parts,
                    characterPose('idle', 0),
                    weapons,
                    facing,
                    animation,
                    time,
                    { width: 180, height: 150 },
                    true,
                    'idle',
                );
                for (const layer of layers) expectInside(layer, swingBounds, facing);
            }
        }
        dispose();
    });

    it.each([
        { secondY: 850, scale: 1, expectedRegions: 2, maxPixels: 24000 },
        { secondY: 50, scale: 1, expectedRegions: 1, maxPixels: 24000 },
        { secondY: 200, scale: 1.2, expectedRegions: 1, maxPixels: 60000 },
    ])(
        'repaints separated or overlapping controls with safe clipping',
        ({ secondY, scale, expectedRegions, maxPixels }) => {
            const { context } = makeContext();
            context.canvas.width = 800;
            context.canvas.height = 1000;
            const root = new SceneNode('root');
            root.syncChildren(
                [
                    {
                        type: 'slider',
                        key: 'first',
                        props: { x: 20, y: 40, width: 200, value: 40, scaleX: scale },
                        children: [],
                    },
                    {
                        type: 'slider',
                        key: 'second',
                        props: { x: 20, y: secondY, width: 200, value: 40 },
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
            root.children[0].setProps({ value: 41 });
            root.children[1].setProps({ value: 41 });
            renderer.render(context, root);
            expect(renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(renderer.getLastRenderStats()!.paintPixels).toBeLessThan(maxPixels);
            expect(clearRect).toHaveBeenCalledTimes(expectedRegions);
        },
    );

    it('keeps unrelated control updates partial beside a custom-rendered uni-app table', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 800;
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const columns = [{ key: 'name', title: 'Name', width: 120, renderCell: () => 'View' }];
        const rows = [{ key: '1', name: 'User' }];
        const tree = (value: number) =>
            compileVueChildren([
                h(Slider, { x: 20, y: 20, width: 200, value }),
                h(Table, { x: 20, y: 200, width: 200, height: 100, columns, rows }),
            ]);
        engine.setStaticCacheEnabled(true);
        engine.update(tree(40));
        engine.render();
        engine.update(tree(41));
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(800 * 800 * 0.02);
        engine.destroy();
    });

    it('repaints only affected table rows when the mouse hover changes', () => {
        const { context } = makeContext();
        context.lineWidth = 1;
        Object.assign(context.canvas, {
            width: 900,
            height: 700,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 700 }),
        });
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        engine.update([
            {
                type: 'table',
                key: 'table',
                props: {
                    x: 100,
                    y: 100,
                    width: 200,
                    height: 160,
                    columns: [{ key: 'name', title: 'Name', width: 180 }],
                    rows: [
                        { key: 'a', name: 'A' },
                        { key: 'b', name: 'B' },
                    ],
                },
                children: [],
            },
        ]);
        engine.setStaticCacheEnabled(true);
        engine.render();
        const hitRevision = engine.scene.hitRevision;
        const move = (y: number) =>
            engine.pointerMove({
                currentTarget: context.canvas,
                clientX: 120,
                clientY: y,
                pointerId: 1,
                pointerType: 'mouse',
                preventDefault: vi.fn(),
            } as CanvasPointerEvent);
        for (const y of [160, 200]) {
            move(y);
            expect(engine.scene.hitRevision).toBe(hitRevision);
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(
                900 * 700 * 0.05,
            );
        }
        engine.pointerLeave('mouse');
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(900 * 700 * 0.05);
        engine.destroy();
    });

    it('uses a full frame when the context cannot report its transform', () => {
        const { context } = makeContext();
        Object.defineProperty(context, 'getTransform', { value: undefined });
        const root = new SceneNode('root');
        root.syncChildren(
            [{ type: 'button', key: 'button', props: { width: 40, height: 20 }, children: [] }],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].setProps({ pressed: true });
        expect(() => renderer.render(context, root)).not.toThrow();
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('isolates nullish component errors and continues rendering siblings', () => {
        const vnode = (
            type: VNode['type'],
            props: Record<string, unknown>,
            children: VNode[] = [],
        ): VNode => ({
            type,
            key: null,
            props,
            children,
        });
        const cases: Array<[VNode, string, string, string]> = [
            [vnode('alert', { title: null }), 'Alert', 'title', 'null'],
            [vnode('alert', {}), 'Alert', 'title', 'undefined'],
            [vnode('input', { padding: null }), 'Input', 'padding', 'null'],
            [vnode('inputNumber', { step: null }), 'InputNumber', 'step', 'null'],
            [vnode('textarea', { rows: null }), 'Textarea', 'rows', 'null'],
            [vnode('datePicker', { minDate: null }), 'DatePicker', 'minDate', 'null'],
            [
                vnode('dropdown', { maxVisibleOptions: null }),
                'Dropdown',
                'maxVisibleOptions',
                'null',
            ],
            [
                vnode('grid', { columns: null, cellHeight: 20, width: 100 }),
                'Grid',
                'columns',
                'null',
            ],
            [
                vnode('grid', { columns: 1, cellHeight: null, width: 100 }),
                'Grid',
                'cellHeight',
                'null',
            ],
            [
                vnode('grid', { columns: 1, cellHeight: 20, width: 100, virtual: true }),
                'Grid',
                'height',
                'undefined',
            ],
            [vnode('flex', {}), 'Flex', 'width', 'undefined'],
            [vnode('scrollView', { width: 100 }), 'ScrollView', 'height', 'undefined'],
            [vnode('pagination', { total: null }), 'Pagination', 'total', 'null'],
            [
                vnode('table', { width: 100, height: 100, rows: null, columns: [] }),
                'Table',
                'rows',
                'null',
            ],
            [
                vnode('table', {
                    width: 100,
                    height: 100,
                    rows: [],
                    columns: [{ key: 'a', title: 'A', width: null }],
                }),
                'Table',
                'columns[0].width',
                'null',
            ],
            [
                vnode('table', {
                    width: 100,
                    height: 100,
                    rows: [],
                    columns: [],
                    selectedRowKeys: null,
                }),
                'Table',
                'selectedRowKeys',
                'null',
            ],
            [
                vnode('table', {
                    width: 100,
                    height: 100,
                    rows: [],
                    columns: [],
                    defaultSelectedRowKeys: null,
                }),
                'Table',
                'defaultSelectedRowKeys',
                'null',
            ],
            [
                vnode('menu', { items: [{ key: 'a', label: null }] }),
                'Menu',
                'items[0].label',
                'null',
            ],
            [vnode('icon', {}), 'Icon', 'name', 'undefined'],
            [
                vnode('canvasView', { width: 10, height: 10, source: null }),
                'CanvasView',
                'source',
                'null',
            ],
            [vnode('customDraw', { width: 10, height: 10 }), 'CustomDraw', 'draw', 'undefined'],
            [
                vnode('popover', {}, [
                    vnode('button', {}),
                    vnode('popoverContent', { height: 50 }),
                ]),
                'PopoverContent',
                'width',
                'undefined',
            ],
            [
                vnode('form', {}, [vnode('formItem', { name: null }, [vnode('input', {})])]),
                'FormItem',
                'name',
                'null',
            ],
            [
                vnode('form', { initialValues: { name: null } }, [
                    vnode('formItem', { name: 'name' }, [vnode('input', {})]),
                ]),
                'Form',
                'initialValues.name',
                'null',
            ],
            [
                vnode('form', {}, [
                    vnode('formItem', { name: 'name' }, [vnode('input', { padding: null })]),
                ]),
                'Input',
                'padding',
                'null',
            ],
            [
                vnode('form', {}, [
                    vnode('formItem', { name: 'choices' }, [
                        vnode('checkbox', { defaultValue: [null] }),
                    ]),
                ]),
                'Checkbox',
                'defaultValue[0]',
                'null',
            ],
            [
                vnode('collapse', { defaultActiveKeys: ['a'] }, [
                    vnode('collapseItem', { id: 'a', title: 'A' }, [
                        vnode('textarea', { rows: null }),
                    ]),
                ]),
                'Textarea',
                'rows',
                'null',
            ],
            [
                vnode('flex', { width: 200 }, [vnode('button', { flexGrow: null })]),
                'Button',
                'flexGrow',
                'null',
            ],
        ];
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            for (const [invalid, component, property, value] of cases) {
                log.mockClear();
                const { context, fill } = makeContext();
                const engine = new CanvasEngine(context, {
                    mount: () => () => {},
                    update: vi.fn(),
                    pickFiles: vi.fn(),
                    setOverlayVisible: vi.fn(),
                    destroy: vi.fn(),
                });
                engine.update([
                    invalid,
                    vnode('rect', { x: 10, y: 10, width: 30, height: 30, color: 'red' }),
                ]);
                engine.render();
                expect(log).toHaveBeenCalledWith(
                    `[canvas-ui] Skipped <${component}>: property "${property}" is ${value}.`,
                );
                expect(fill).toHaveBeenCalled();
                expect(engine.scene.children[1].type).toBe('rect');
                engine.destroy();
            }
        } finally {
            log.mockRestore();
        }
    });

    it('keeps accepted null text and recovers when an invalid component is corrected', () => {
        const { context } = makeContext();
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            const engine = new CanvasEngine(context, {
                mount: () => () => {},
                update: vi.fn(),
                pickFiles: vi.fn(),
                setOverlayVisible: vi.fn(),
                destroy: vi.fn(),
            });
            const text: VNode = { type: 'text', key: 'text', props: { text: null }, children: [] };
            const alert = (title: unknown): VNode => ({
                type: 'alert',
                key: 'alert',
                props: { title },
                children: [],
            });
            engine.update([text, alert(undefined)]);
            expect(engine.scene.children[0].type).toBe('text');
            expect(engine.scene.children[1].type).toBe('group');
            expect(log).toHaveBeenCalledOnce();
            engine.update([text, alert('Ready')]);
            expect(engine.scene.children[1].type).toBe('alert');
            expect(log).toHaveBeenCalledOnce();
            engine.render();
            engine.destroy();
        } finally {
            log.mockRestore();
        }
    });

    it('reports the nullish property when drawing a scene directly', () => {
        const { context, fill } = makeContext();
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        try {
            const scene = new SceneNode('root');
            scene.syncChildren(
                [
                    { type: 'icon', key: null, props: { name: null }, children: [] },
                    { type: 'rect', key: null, props: { width: 20, height: 20 }, children: [] },
                ],
                () => {},
            );
            new CanvasRenderer().render(context, scene);
            expect(log).toHaveBeenCalledWith(
                '[canvas-ui] Skipped <Icon>: property "name" is null.',
                expect.any(Error),
            );
            expect(fill).toHaveBeenCalled();
        } finally {
            log.mockRestore();
        }
    });

    it('clears a dismissed alert locally and removes its close hit target', () => {
        const { context } = makeContext();
        context.lineWidth = 1;
        Object.assign(context.canvas, {
            width: 900,
            height: 700,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 700 }),
            setPointerCapture: vi.fn(),
            releasePointerCapture: vi.fn(),
            hasPointerCapture: () => false,
        });
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const onClose = vi.fn();
        engine.update([
            {
                type: 'alert',
                key: 'alert',
                props: { x: 200, y: 200, width: 200, title: 'Saved', closable: true, onClose },
                children: [],
            },
        ]);
        engine.setStaticCacheEnabled(true);
        engine.render();
        const hitRevision = engine.scene.hitRevision;
        const event: CanvasPointerEvent = {
            currentTarget: context.canvas,
            clientX: 390,
            clientY: 210,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        };
        vi.mocked(context.clearRect).mockClear();
        engine.pointerDown(event);
        engine.pointerUp(event);
        expect(onClose).toHaveBeenCalledOnce();
        expect(engine.scene.hitRevision).toBeGreaterThan(hitRevision);
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(context.clearRect).toHaveBeenCalledWith(197, 197, 206, 50);
        engine.pointerDown(event);
        engine.pointerUp(event);
        expect(onClose).toHaveBeenCalledOnce();
        engine.destroy();
    });

    it('repaints playing and seeked video nodes locally but falls back on geometry changes', () => {
        const { context } = makeContext();
        context.canvas.width = 1200;
        context.canvas.height = 900;
        context.lineWidth = 1;
        context.measureText = measureInk;
        const media = Object.assign(new EventTarget(), {
            readyState: 2,
            seeking: false,
            videoWidth: 320,
            videoHeight: 180,
            currentTime: 0,
            duration: 60,
            paused: false,
            ended: false,
            muted: false,
            loop: false,
            load: vi.fn(),
            pause: vi.fn(),
            play: vi.fn(() => Promise.resolve()),
            removeAttribute: vi.fn(),
        });
        vi.stubGlobal('document', {
            createElement: (tag: string) =>
                tag === 'canvas' ? { getContext: () => context } : media,
        });
        try {
            const scene = new SceneNode('root');
            scene.syncChildren(
                [
                    {
                        type: 'video',
                        key: 'video',
                        props: {
                            src: 'clip.mp4',
                            x: 200,
                            y: 200,
                            width: 320,
                            height: 180,
                            controls: true,
                            controlsOnHover: true,
                        },
                        children: [],
                    },
                ],
                () => {},
            );
            const state = new EngineState();
            const renderer = new CanvasRenderer();
            const core: EngineCore = {
                scene,
                renderer,
                context,
                inputBridge: {} as WebInputBridge,
                pixelRatio: 1,
                refreshVirtualGrids: () => {},
            };
            syncVideos(core, state);
            renderer.setStaticCacheEnabled(true);
            renderer.render(context, scene);
            const revision = scene.hitRevision;
            advanceVideos(core, state);
            renderer.render(context, scene);
            expect(renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(scene.hitRevision).toBe(revision);
            scene.children[0].setProps({ _videoControlsVisible: true, _videoScrubRatio: 0.5 });
            renderer.render(context, scene);
            expect(renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(scene.hitRevision).toBe(revision);
            media.dispatchEvent(new Event('seeked'));
            renderer.render(context, scene);
            expect(renderer.getLastRenderStats()?.mode).toBe('partial');
            scene.children[0].setProps({ x: 400 });
            advanceVideos(core, state);
            renderer.render(context, scene);
            expect(renderer.getLastRenderStats()?.mode).toBe('full');
            state.videoElements.get(scene.children[0])?.dispose();
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('falls back for a video whose dimensions are intrinsic', () => {
        const { context } = makeContext();
        context.canvas.width = 1200;
        context.canvas.height = 900;
        const scene = new SceneNode('root');
        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'video',
                    props: {
                        src: 'clip.mp4',
                        _videoElement: { readyState: 0, videoWidth: 320, videoHeight: 180 },
                    },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, scene);
        scene.children[0].markPaintDirty();
        renderer.render(context, scene);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('repaints dropdown open, hover, scroll and close within both popup bounds', () => {
        const { context } = makeContext();
        context.measureText = measureInk;
        context.lineWidth = 1;
        Object.assign(context.canvas, {
            width: 880,
            height: 820,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 880, height: 820 }),
            setPointerCapture: vi.fn(),
            releasePointerCapture: vi.fn(),
            hasPointerCapture: () => false,
        });
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const onChange = vi.fn();
        engine.update([
            {
                type: 'dropdown',
                key: 'dropdown',
                props: {
                    x: 100,
                    y: 100,
                    width: 160,
                    height: 30,
                    options: ['A', 'B', 'C', 'D'],
                    maxVisibleOptions: 2,
                    onChange,
                },
                children: [],
            },
        ]);
        engine.setStaticCacheEnabled(true);
        engine.render();
        const pointer = (x: number, y: number): CanvasPointerEvent => ({
            currentTarget: context.canvas,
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
        const expectPartial = () => {
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(0.1 * 880 * 820);
        };
        click(110, 110);
        expectPartial();
        engine.pointerMove(pointer(110, 145));
        expect(engine.scene.children[0].props._hoverOption).toBe(0);
        expectPartial();
        engine.wheel({
            currentTarget: context.canvas,
            clientX: 110,
            clientY: 145,
            deltaY: 30,
            preventDefault: vi.fn(),
        });
        expectPartial();
        const clear = vi.mocked(context.clearRect);
        clear.mockClear();
        click(110, 145);
        expect(onChange).toHaveBeenCalledWith('B');
        expectPartial();
        expect(clear).toHaveBeenCalledWith(97, 97, 166, 96);
        engine.destroy();
    });

    it('repaints a tooltip on hover and clears its previous overlay on close', () => {
        vi.useFakeTimers();
        try {
            const { context } = makeContext();
            context.measureText = measureInk;
            Object.assign(context.canvas, {
                width: 880,
                height: 820,
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 880, height: 820 }),
            });
            const engine = new CanvasEngine(context, {
                mount: () => () => {},
                update: vi.fn(),
                pickFiles: vi.fn(),
                setOverlayVisible: vi.fn(),
                destroy: vi.fn(),
            });
            engine.update([
                {
                    type: 'tooltip',
                    key: 'tooltip',
                    props: { x: 100, y: 100, text: 'Helpful text' },
                    children: [
                        {
                            type: 'button',
                            key: null,
                            props: { width: 100, height: 30, text: 'Help' },
                            children: [],
                        },
                    ],
                },
                {
                    type: 'stack',
                    key: 'stack',
                    props: { x: 400, y: 100, gap: 12 },
                    children: [0, 1].map((index) => ({
                        type: 'input',
                        key: String(index),
                        props: {},
                        children: [],
                    })),
                },
            ]);
            engine.setStaticCacheEnabled(true);
            engine.render();
            const stackRevision = engine.scene.children[1].revision;
            const pointer = (x: number, y: number): CanvasPointerEvent => ({
                currentTarget: context.canvas,
                clientX: x,
                clientY: y,
                pointerId: 1,
                pointerType: 'mouse',
                preventDefault: vi.fn(),
            });
            engine.pointerMove(pointer(110, 110));
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(engine.scene.children[1].revision).toBe(stackRevision);
            const content = engine.scene.children[0].children[1];
            const x = Number(content.props._popupX);
            const y = Number(content.props._popupY);
            const width = Number(content.props.width);
            const height = Number(content.props.height);
            const clear = vi.mocked(context.clearRect);
            clear.mockClear();
            engine.pointerMove(pointer(600, 600));
            vi.advanceTimersByTime(120);
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
            const [left, top, paintedWidth, paintedHeight] = clear.mock.calls[0];
            expect(left).toBeLessThanOrEqual(x);
            expect(top).toBeLessThanOrEqual(y);
            expect(left + paintedWidth).toBeGreaterThanOrEqual(x + width);
            expect(top + paintedHeight).toBeGreaterThanOrEqual(y + height);
            engine.destroy();
        } finally {
            vi.useRealTimers();
        }
    });

    it('repaints date picker bridge events locally', () => {
        const { context } = makeContext();
        context.measureText = measureInk;
        context.lineWidth = 1;
        context.canvas.width = 880;
        context.canvas.height = 820;
        let events: InputEvents | undefined;
        const engine = new CanvasEngine(context, {
            mount: (_id, _props, _layout, nextEvents) => {
                events = nextEvents;
                return () => {};
            },
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        engine.update([{ type: 'datePicker', key: null, props: { x: 100, y: 100 }, children: [] }]);
        engine.setStaticCacheEnabled(true);
        engine.render();
        expect(events).toBeDefined();
        events?.focus();
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        events?.input('2026-12-09', 10);
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.scene.children[0].props.value).toBe('2026-12-09');
        events?.input('x'.repeat(100), 100);
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
        engine.destroy();
    });

    it('repaints a tab selection and updates hit targets within the clipped tab panel', () => {
        const { context } = makeContext();
        Object.assign(context.canvas, {
            width: 880,
            height: 820,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 880, height: 820 }),
            setPointerCapture: vi.fn(),
            releasePointerCapture: vi.fn(),
            hasPointerCapture: () => false,
        });
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const onChange = vi.fn();
        engine.update([
            {
                type: 'tabs',
                key: null,
                props: { x: 100, y: 100, width: 300, height: 160, onChange },
                children: ['a', 'b'].map((id) => ({
                    type: 'tabItem',
                    key: id,
                    props: { id, title: id },
                    children: [
                        {
                            type: 'button',
                            key: null,
                            props: { x: 10, y: 10, text: id, onClick: vi.fn() },
                            children: [],
                        },
                    ],
                })),
            },
        ]);
        engine.setStaticCacheEnabled(true);
        engine.render();
        const pointer = (x: number, y: number): CanvasPointerEvent => ({
            currentTarget: context.canvas,
            clientX: x,
            clientY: y,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        });
        engine.pointerDown(pointer(340, 110));
        engine.pointerUp(pointer(340, 110));
        engine.render();
        expect(onChange).toHaveBeenCalledWith('b');
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.scene.children[0].children[0].props.visible).toBe(false);
        expect(engine.scene.children[0].children[1].props.visible).toBe(true);
        engine.pointerDown(pointer(115, 155));
        engine.pointerUp(pointer(115, 155));
        expect(engine.scene.children[0].children[1].children[0].props.onClick).toHaveBeenCalled();
        expect(
            engine.scene.children[0].children[0].children[0].props.onClick,
        ).not.toHaveBeenCalled();
        engine.destroy();
    });

    it('repaints old and new collapse layouts and updates moved header hit targets', () => {
        const { context } = makeContext();
        context.lineWidth = 1;
        context.measureText = (text: string) =>
            ({
                width: text.length * 8,
                actualBoundingBoxLeft: 0,
                actualBoundingBoxRight: text.length * 8,
                actualBoundingBoxAscent: 0,
                actualBoundingBoxDescent: 18,
            }) as TextMetrics;
        Object.assign(context.canvas, {
            width: 880,
            height: 820,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 880, height: 820 }),
            setPointerCapture: vi.fn(),
            releasePointerCapture: vi.fn(),
            hasPointerCapture: () => false,
        });
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const onChange = vi.fn();
        engine.update([
            {
                type: 'collapse',
                key: null,
                props: {
                    x: 100,
                    y: 100,
                    width: 300,
                    defaultActiveKeys: ['a'],
                    accordion: true,
                    onChange,
                },
                children: ['a', 'b'].map((id) => ({
                    type: 'collapseItem',
                    key: id,
                    props: { id, title: id, height: 72 },
                    children: [
                        {
                            type: 'text',
                            key: null,
                            props: { x: 12, y: 8, text: `Content ${id}` },
                            children: [],
                        },
                        ...(id === 'a'
                            ? [
                                  {
                                      type: 'input' as const,
                                      key: null,
                                      props: { x: 12, y: 24, width: 200, placeholder: 'Name' },
                                      children: [],
                                  },
                              ]
                            : []),
                    ],
                })),
            },
        ]);
        engine.setStaticCacheEnabled(true);
        engine.render();
        const pointer = (x: number, y: number): CanvasPointerEvent => ({
            currentTarget: context.canvas,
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
        click(110, 222);
        engine.render();
        expect(onChange).toHaveBeenLastCalledWith(['b']);
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(0.2 * 880 * 820);
        expect(engine.scene.children[0].children[1].props.y).toBe(40);
        click(110, 150);
        engine.render();
        expect(onChange).toHaveBeenLastCalledWith([]);
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        const content = engine.scene.children[0].children[1].children[0];
        content.setProps({ text: 'A new value' });
        click(110, 150);
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
        engine.destroy();
    });

    it.each(['flex', 'stack'] as const)(
        'repaints nested content and moving siblings inside %s',
        (layoutType) => {
            const { context } = makeContext();
            context.lineWidth = 1;
            context.measureText = measureInk;
            Object.assign(context.canvas, {
                width: 1400,
                height: 6200,
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 1400, height: 6200 }),
                setPointerCapture: vi.fn(),
                releasePointerCapture: vi.fn(),
                hasPointerCapture: () => false,
            });
            const engine = new CanvasEngine(context, {
                mount: () => () => {},
                update: vi.fn(),
                pickFiles: vi.fn(),
                setOverlayVisible: vi.fn(),
                destroy: vi.fn(),
            });
            engine.setStaticCacheEnabled(true);
            const nodes: VNode[] = [
                {
                    type: 'group',
                    key: 'group',
                    props: { x: 44, y: 1120 },
                    children: [
                        {
                            type: layoutType,
                            key: 'flex',
                            props: { y: 240, width: 320, wrap: true },
                            children: [
                                {
                                    type: 'collapse',
                                    key: 'collapse',
                                    props: {
                                        width: 320,
                                        defaultActiveKeys: ['details'],
                                        accordion: true,
                                    },
                                    children: [
                                        {
                                            type: 'collapseItem',
                                            key: 'details',
                                            props: { id: 'details', title: 'Details', height: 72 },
                                            children: [
                                                {
                                                    type: 'text',
                                                    key: null,
                                                    props: { text: 'Panel content', x: 12, y: 8 },
                                                    children: [],
                                                },
                                                {
                                                    type: 'input',
                                                    key: null,
                                                    props: { x: 12, y: 24 },
                                                    children: [],
                                                },
                                                {
                                                    type: 'group',
                                                    key: 'content-group',
                                                    props: { x: 240, y: 4 },
                                                    children: [
                                                        {
                                                            type: 'rect',
                                                            key: null,
                                                            props: { width: 30, height: 24 },
                                                            children: [],
                                                        },
                                                        {
                                                            type: 'button',
                                                            key: null,
                                                            props: {
                                                                y: 28,
                                                                text: 'Nested',
                                                                width: 80,
                                                            },
                                                            children: [],
                                                        },
                                                        {
                                                            type: 'textarea',
                                                            key: null,
                                                            props: { y: 80, width: 80 },
                                                            children: [],
                                                        },
                                                        {
                                                            type: 'scrollView',
                                                            key: null,
                                                            props: {
                                                                y: 185,
                                                                width: 80,
                                                                height: 45,
                                                            },
                                                            children: [
                                                                {
                                                                    type: 'rect',
                                                                    key: null,
                                                                    props: {
                                                                        y: 30,
                                                                        width: 80,
                                                                        height: 60,
                                                                    },
                                                                    children: [],
                                                                },
                                                            ],
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                        ...['more', 'more2'].map((id) => ({
                                            type: 'collapseItem' as const,
                                            key: id,
                                            props: { id, title: id, height: 72 },
                                            children: [
                                                {
                                                    type: 'input' as const,
                                                    key: null,
                                                    props: { x: 12, y: 8 },
                                                    children: [],
                                                },
                                            ],
                                        })),
                                    ],
                                },
                                {
                                    type: 'radio',
                                    key: 'radio',
                                    props: {
                                        options: ['Small', 'Medium', 'Large', 'Large2', 'Large3'],
                                        value: 'Medium',
                                        y: 40,
                                    },
                                    children: [],
                                },
                                {
                                    type: 'checkbox',
                                    key: 'checkbox',
                                    props: {
                                        options: ['Email', 'SMS', 'SMS2', 'SMS3'],
                                        value: ['SMS'],
                                        y: 60,
                                    },
                                    children: [],
                                },
                                {
                                    type: 'group',
                                    key: 'moving-group',
                                    props: {},
                                    children: [
                                        {
                                            type: 'text',
                                            key: null,
                                            props: { text: 'Nested sibling' },
                                            children: [],
                                        },
                                        {
                                            type: 'rect',
                                            key: null,
                                            props: { y: 24, width: 50, height: 20 },
                                            children: [],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ];
            engine.update(nodes);
            engine.render();
            const pointer: CanvasPointerEvent = {
                currentTarget: context.canvas,
                clientX: 100,
                clientY: 1380,
                pointerId: 1,
                pointerType: 'mouse',
                preventDefault: vi.fn(),
            };
            const radio = engine.getNode('radio');
            const checkbox = engine.getNode('checkbox');
            const movingGroup = engine.getNode('moving-group');
            expect(radio).toBeDefined();
            expect(checkbox).toBeDefined();
            expect(movingGroup).toBeDefined();
            if (!radio || !checkbox || !movingGroup) throw new Error('Expected layout children');
            const positions = () =>
                [radio, checkbox, movingGroup].map((node) => {
                    const [, , , , x, y] = nodeTransform(node);
                    return { x: x + 9, y: y + 14 };
                });
            for (let i = 0; i < 2; i++) {
                const before = positions();
                vi.mocked(context.clearRect).mockClear();
                engine.pointerDown(pointer);
                engine.pointerUp(pointer);
                engine.render();
                const after = positions();
                expect(after[0].y).not.toBe(before[0].y);
                expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
                const clear = vi.mocked(context.clearRect).mock.lastCall;
                expect(clear).toBeDefined();
                if (!clear) throw new Error('Expected repaint region');
                const [x, y, width, height] = clear;
                for (const point of [...before, ...after]) {
                    expect(x).toBeLessThanOrEqual(point.x - 9);
                    expect(y).toBeLessThanOrEqual(point.y - 9);
                    expect(x + width).toBeGreaterThanOrEqual(point.x + 9);
                    expect(y + height).toBeGreaterThanOrEqual(point.y + 9);
                }
                expect(y).toBeLessThanOrEqual(1360);
                expect(y + height).toBeGreaterThanOrEqual(1360 + 3 * 40 + 72);
            }
            context.measureText = (text: string) =>
                text === 'Large3' ? ({ width: 48 } as TextMetrics) : measureInk(text);
            engine.pointerDown(pointer);
            engine.pointerUp(pointer);
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
            context.measureText = measureInk;
            const content = nodes[0].children[0].children[0].children[0].children;
            content.push({
                type: 'customDraw',
                key: 'custom',
                props: { width: 10, height: 10, draw: () => {} },
                children: [],
            });
            engine.update(nodes);
            engine.pointerDown(pointer);
            engine.pointerUp(pointer);
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
            engine.pointerDown(pointer);
            engine.pointerUp(pointer);
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
            engine.destroy();
        },
    );

    it('repaints collapse theme changes fully when static caching is enabled', () => {
        const { context, fill } = makeContext();
        const colors: string[] = [];
        fill.mockImplementation(() => colors.push(String(context.fillStyle)));
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        try {
            engine.setStaticCacheEnabled(true);
            engine.update([
                {
                    type: 'collapse',
                    key: 'collapse',
                    props: { width: 80 },
                    children: [
                        {
                            type: 'collapseItem',
                            key: 'item',
                            props: { id: 'item', title: 'Title' },
                            children: [],
                        },
                    ],
                },
            ]);
            engine.render();
            colors.length = 0;
            setWorkerThemeColors({ '--canvas-ui-collapse-header-background': '#abcdef' });
            engine.requestRender();
            engine.render();

            expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
            expect(colors).toContain('#abcdef');
        } finally {
            setWorkerThemeColors({});
            engine.destroy();
        }
    });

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
        engine.setAccessibilityEnabled(true);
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
        engine.setAccessibilityEnabled(true);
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
        const row = engine.scene.children[0].children[1].children[0];
        expect(
            row.children.find((child) => child.props._rawKey === 'selection')?.props.value,
        ).toEqual(['a']);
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

    it('repaints the complete backdrop of glass surfaces intersecting a partial frame', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 800;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassButton',
                    key: 'button',
                    props: { x: 100, y: 100, width: 80, height: 30 },
                    children: [],
                },
                {
                    type: 'glassCard',
                    key: 'card',
                    props: { x: 100, y: 170, width: 200, height: 100 },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        vi.mocked(context.clearRect).mockClear();
        root.children[0].setProps({ _hoverProgress: 0.5 });
        renderer.render(context, root);

        const [x, y, width, height] = vi.mocked(context.clearRect).mock.calls[0];
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(x).toBeLessThanOrEqual(100);
        expect(y).toBeLessThanOrEqual(170);
        expect(x + width).toBeGreaterThanOrEqual(300);
        expect(y + height).toBeGreaterThanOrEqual(270);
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
            if (type === 'glassInput') {
                Object.assign(context, {
                    shadowColor: 'rgba(0, 0, 0, 0)',
                    shadowBlur: 0,
                    shadowOffsetX: 0,
                    shadowOffsetY: 0,
                });
            }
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

    it.each(['scrollView', 'grid', 'menu'] as const)(
        'locally repaints the expanded %s scrollbar during touch and release',
        (type) => {
            const { context } = makeContext();
            context.canvas.width = 800;
            context.canvas.height = 800;
            const root = new SceneNode('root');
            root.syncChildren(
                [
                    {
                        type,
                        key: 'scroll',
                        props: {
                            x: 100,
                            y: 100,
                            width: 200,
                            height: 100,
                            _gridContentHeight: 400,
                            _scrollTop: 0,
                            _menuScrollTop: 0,
                            items: Array.from({ length: 10 }, (_, index) => ({
                                key: String(index),
                                label: String(index),
                            })),
                        },
                        children:
                            type === 'menu'
                                ? []
                                : [
                                      {
                                          type: 'rect',
                                          key: 'content',
                                          props: { y: 0, width: 100, height: 400 },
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
            const checkRegion = (checkTop: boolean, checkBottom: boolean) => {
                renderer.render(context, root);
                expect(renderer.getLastRenderStats()?.mode).toBe('partial');
                expect(renderer.getLastRenderStats()!.paintPixels).toBeLessThan(800 * 800 * 0.08);
                const calls = vi.mocked(context.clearRect).mock.calls;
                const [x, y, width, height] = calls[calls.length - 1];
                expect(x + width).toBeGreaterThanOrEqual(317);
                if (checkTop) expect(y).toBeLessThanOrEqual(84);
                if (checkBottom) expect(y + height).toBeGreaterThanOrEqual(216);
            };
            scroll.setProps({ _scrollbarDragProgress: 1 });
            checkRegion(true, false);
            scroll.setProps(type === 'menu' ? { _menuScrollTop: 300 } : { _scrollTop: 300 });
            if (type !== 'menu') scroll.children[0].setProps({ y: -300 });
            checkRegion(true, true);
            scroll.setProps({ _scrollbarDragProgress: 0 });
            checkRegion(false, true);
        },
    );

    it('does not repaint unchanged flex and stack layouts after a scene update', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 800;
        context.lineWidth = 1;
        context.measureText = measureInk;
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const tree = (text: string, width = 300, color = '#333'): VNode[] => [
            { type: 'text', key: 'label', props: { x: 10, y: 10, text }, children: [] },
            {
                type: 'flex',
                key: 'flex',
                props: { x: 100, y: 100, width, gap: 10 },
                children: [
                    {
                        type: 'stack',
                        key: 'stack',
                        props: { gap: 10 },
                        children: [
                            {
                                type: 'button',
                                key: 'a',
                                props: { width: 80, text: 'A' },
                                children: [],
                            },
                            {
                                type: 'button',
                                key: 'b',
                                props: { width: 80, text: 'B' },
                                children: [],
                            },
                        ],
                    },
                ],
            },
            {
                type: 'scrollView',
                key: 'scroll',
                props: {
                    x: 500,
                    y: 100,
                    width: 100,
                    height: 100,
                    scrollbarTrackColor: {
                        type: 'linear',
                        direction: 'vertical',
                        stops: [
                            { offset: 0, color },
                            { offset: 1, color: '#fff' },
                        ],
                    },
                },
                children: [{ type: 'rect', key: null, props: { y: 150 }, children: [] }],
            },
        ];
        engine.setStaticCacheEnabled(true);
        engine.update(tree('Count: 1'));
        engine.render();
        engine.update(tree('Count: 2'));
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(800 * 800 * 0.1);

        engine.update(tree('Count: 3', 200));
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');

        engine.requestRender();
        engine.update(tree('Count: 4', 200));
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');

        engine.update(tree('Count: 5', 200, '#444'));
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
        engine.destroy();
    });

    it('preserves pending paint-only choice changes while recalculating flex layout', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 800;
        context.lineWidth = 1;
        context.measureText = measureInk;
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const tree = (value: string): VNode[] => [
            {
                type: 'flex',
                key: 'flex',
                props: { x: 100, y: 100, width: 300 },
                children: [
                    {
                        type: 'radio',
                        key: 'choice',
                        props: { options: ['A', 'B'], value },
                        children: [],
                    },
                ],
            },
        ];
        engine.setStaticCacheEnabled(true);
        engine.update(tree('A'));
        engine.render();
        const choice = engine.scene.children[0].children[0];
        choice.setProps({ value: 'B' });
        engine.update(tree('B'));
        expect(choice.paintOnlyDirty).toBe(true);
        expect(choice.previousProps?.value).toBe('A');
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        engine.destroy();
    });

    it('retains paint-only changes after stack layout is restored during reconciliation', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 800;
        context.lineWidth = 1;
        context.measureText = measureInk;
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const tree = (value: number, width = 280): VNode[] => [
            {
                type: 'stack',
                key: 'stack',
                props: { x: 100, y: 100, gap: 12 },
                children: [
                    { type: 'text', key: 'label', props: { text: 'Volume' }, children: [] },
                    {
                        type: 'glassSlider',
                        key: 'slider',
                        props: { width, value },
                        children: [],
                    },
                ],
            },
        ];
        engine.setStaticCacheEnabled(true);
        engine.update(tree(40));
        engine.render();
        const slider = engine.scene.children[0].children[1];
        engine.update(tree(60));
        expect(slider.paintOnlyDirty).toBe(true);
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(800 * 800 * 0.1);

        engine.update(tree(60, 300));
        expect(slider.paintOnlyDirty).toBe(false);
        engine.destroy();
    });

    it.each([
        {
            type: 'inputNumber',
            props: { x: 100, y: 100, width: 200, value: '1' },
            nextProps: { value: '2' },
            maxWidth: 210,
            maxHeight: 50,
        },
        {
            type: 'checkbox',
            props: {
                x: 100,
                y: 100,
                options: ['A very long first option label', 'A very long second option label'],
                value: ['A very long first option label'],
            },
            nextProps: { value: ['A very long second option label'] },
            maxWidth: 360,
            maxHeight: 24,
        },
        {
            type: 'radio',
            props: {
                x: 100,
                y: 100,
                options: ['A very long first option label', 'A very long second option label'],
                value: 'A very long first option label',
            },
            nextProps: { value: 'A very long second option label' },
            maxWidth: 360,
            maxHeight: 24,
        },
        {
            type: 'slider',
            props: { x: 100, y: 100, width: 300, height: 32, value: 0 },
            nextProps: { value: 100 },
            maxWidth: 340,
            maxHeight: 40,
        },
    ] as const)('keeps $type value changes inside tight local damage bounds', (testCase) => {
        const { context } = makeContext();
        context.canvas.width = 1200;
        context.canvas.height = 900;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: testCase.type,
                    key: 'control',
                    props: testCase.props,
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        vi.mocked(context.clearRect).mockClear();
        root.children[0].setProps(testCase.nextProps);
        renderer.render(context, root);

        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(renderer.getLastRenderStats()!.paintPixels).toBeLessThan(
            1200 * 900 * (testCase.type === 'slider' ? 0.015 : 0.01),
        );
        const [, , width, height] = vi.mocked(context.clearRect).mock.calls[0];
        expect(width).toBeLessThan(testCase.maxWidth);
        expect(height).toBeLessThan(testCase.maxHeight);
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

    it('repaints controlled Counter values and limit states locally', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        context.lineWidth = 1;
        context.measureText = measureInk;
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const tree = (value: number, fontSize = 16): VNode[] => [
            {
                type: 'counter',
                key: 'counter',
                props: { x: 100, y: 100, min: 0, max: 2, value, fontSize },
                children: [],
            },
        ];
        engine.setStaticCacheEnabled(true);
        engine.update(tree(0));
        engine.render();
        for (const value of [1, 2, 1, 0]) {
            engine.update(tree(value));
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(8000);
        }
        engine.update(tree(1, 24));
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
        engine.destroy();
    });

    it('repaints uncontrolled Counter changes after pointer activation', () => {
        const { context } = makeContext();
        Object.assign(context.canvas, {
            width: 800,
            height: 600,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
            setPointerCapture: vi.fn(),
            releasePointerCapture: vi.fn(),
            hasPointerCapture: () => false,
        });
        context.lineWidth = 1;
        context.measureText = measureInk;
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const onChange = vi.fn();
        engine.setStaticCacheEnabled(true);
        engine.update([
            {
                type: 'counter',
                key: 'counter',
                props: { x: 100, y: 100, defaultValue: 0, min: 0, max: 2, onChange },
                children: [],
            },
        ]);
        engine.render();
        const pointer: CanvasPointerEvent = {
            currentTarget: context.canvas,
            clientX: 190,
            clientY: 114,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: vi.fn(),
        };
        for (const [value, clientX] of [
            [1, 190],
            [2, 190],
            [1, 110],
            [0, 110],
        ]) {
            engine.pointerDown({ ...pointer, clientX });
            engine.pointerUp({ ...pointer, clientX });
            expect(onChange).toHaveBeenLastCalledWith(value);
            engine.render();
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(8000);
        }
        engine.destroy();
    });

    it('falls back when Counter text ink bounds are unavailable', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        context.lineWidth = 1;
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const tree = (value: number): VNode[] => [
            {
                type: 'counter',
                key: 'counter',
                props: { x: 100, y: 100, value },
                children: [],
            },
        ];
        engine.setStaticCacheEnabled(true);
        engine.update(tree(1));
        engine.render();
        engine.update(tree(2));
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('full');
        engine.destroy();
    });

    it('includes Counter glyphs extending beyond its nominal height', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        context.lineWidth = 1;
        context.measureText = (text) =>
            context.font.startsWith('100px')
                ? ({
                      width: 30,
                      actualBoundingBoxLeft: 15,
                      actualBoundingBoxRight: 15,
                      actualBoundingBoxAscent: 80,
                      actualBoundingBoxDescent: 20,
                  } as TextMetrics)
                : measureInk(text);
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const tree = (value: number): VNode[] => [
            {
                type: 'counter',
                key: 'counter',
                props: { x: 100, y: 100, fontSize: 100, value },
                children: [],
            },
        ];
        engine.setStaticCacheEnabled(true);
        engine.update(tree(1));
        engine.render();
        vi.mocked(context.clearRect).mockClear();
        engine.update(tree(2));
        engine.render();
        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(
            vi
                .mocked(context.clearRect)
                .mock.calls.some(([, y, , height]) => y <= 64 && y + height >= 164),
        ).toBe(true);
        engine.destroy();
    });

    it('repaints both thumb positions of a narrow ordinary switch without excessive padding', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'switch',
                    key: 'switch',
                    props: { x: 100, y: 100, width: 5, height: 40, checked: false },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        vi.mocked(context.clearRect).mockClear();
        root.children[0].setProps({ checked: true });
        renderer.render(context, root);

        const [x, y, width, height] = vi.mocked(context.clearRect).mock.calls[0];
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(x).toBeLessThanOrEqual(68);
        expect(x + width).toBeGreaterThanOrEqual(137);
        expect(y).toBeLessThanOrEqual(100);
        expect(y + height).toBeGreaterThanOrEqual(140);
        expect(width).toBeLessThan(80);
        expect(height).toBeLessThan(50);
    });

    it.each([Switch, GlassSwitch])(
        'repaints a uni-app switch after touch and reconciliation',
        (Control) => {
            const { context } = makeContext();
            Object.assign(context.canvas, {
                width: 500,
                height: 500,
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 500, height: 500 }),
                setPointerCapture: vi.fn(),
                releasePointerCapture: vi.fn(),
                hasPointerCapture: () => false,
            });
            const engine = new CanvasEngine(context, {
                mount: () => () => {},
                update: vi.fn(),
                pickFiles: vi.fn(),
                setOverlayVisible: vi.fn(),
                destroy: vi.fn(),
            });
            const onChange = vi.fn();
            const tree = (checked: boolean) =>
                compileVueChildren([h(Control, { x: 100, y: 100, checked, onChange })]);
            engine.setStaticCacheEnabled(true);
            engine.update(tree(false));
            engine.render();
            Object.assign(context, {
                shadowColor: 'rgba(0, 0, 0, 0)',
                shadowBlur: 0,
                shadowOffsetX: 0,
                shadowOffsetY: 0,
            });
            const event: CanvasPointerEvent = {
                currentTarget: context.canvas,
                clientX: 110,
                clientY: 110,
                pointerId: 1,
                pointerType: 'touch',
                preventDefault: vi.fn(),
            };
            engine.pointerDown(event);
            engine.pointerUp(event);
            expect(onChange).toHaveBeenCalledWith(true);
            engine.update(tree(true));
            engine.render();

            expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(
                500 * 500 * 0.05,
            );
            engine.destroy();
        },
    );

    it('keeps glass switch animation partial among nearby glass controls', () => {
        const { context } = makeContext();
        context.canvas.width = 344;
        context.canvas.height = 680;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'rect',
                    key: 'background',
                    props: { width: 344, height: 680 },
                    children: [],
                },
                {
                    type: 'glassSlider',
                    key: 'slider',
                    props: { x: 16, y: 180, width: 280 },
                    children: [],
                },
                {
                    type: 'glassSwitch',
                    key: 'switch',
                    props: { x: 16, y: 230, checked: false },
                    children: [],
                },
                {
                    type: 'glassTabs',
                    key: 'tabs',
                    props: { x: 16, y: 315, width: 240 },
                    children: [],
                },
                {
                    type: 'glassRadio',
                    key: 'radio',
                    props: { x: 16, y: 380, options: ['A', 'B', 'C'] },
                    children: [],
                },
                {
                    type: 'glassCheckbox',
                    key: 'checkbox',
                    props: { x: 16, y: 430, options: ['A', 'B', 'C'] },
                    children: [],
                },
                {
                    type: 'glassCard',
                    key: 'card',
                    props: { x: 16, y: 480, width: 200, height: 80 },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        Object.assign(context, {
            shadowColor: 'rgba(0, 0, 0, 0)',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
        });
        root.children[2].setProps({ checked: true, _glassPosition: 0.5, _hoverProgress: 1 });
        renderer.render(context, root);

        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(renderer.getLastRenderStats()!.paintPixels).toBeLessThan(344 * 680 * 0.25);
    });

    it.each([1, 2])('includes the animated glass thumb and shadow at pixel ratio %s', (ratio) => {
        const { context } = makeContext();
        context.canvas.width = 400 * ratio;
        context.canvas.height = 400 * ratio;
        context.getTransform = () => ({ a: ratio, b: 0, c: 0, d: ratio, e: 0, f: 0 }) as DOMMatrix;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassSwitch',
                    key: 'switch',
                    props: { x: 100, y: 100, checked: false },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        Object.assign(context, {
            shadowColor: 'rgba(0, 0, 0, 0)',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
        });
        vi.mocked(context.clearRect).mockClear();
        root.children[0].setProps({
            checked: true,
            _glassPosition: 0.5,
            _hoverProgress: 1,
            _hoverVelocity: -8,
        });
        renderer.render(context, root);

        const [x, y, width, height] = vi.mocked(context.clearRect).mock.calls[0];
        const extent = 9 * 1.75 * 1.188;
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(x).toBeLessThanOrEqual((112 - extent) * ratio - 19);
        expect(x + width).toBeGreaterThanOrEqual((132 + extent) * ratio + 19);
        expect(y).toBeLessThanOrEqual((112 - extent - 1.75) * ratio - 19);
        expect(y + height).toBeGreaterThanOrEqual((112 + extent) * ratio + 19);
    });

    it('keeps glass tabs selection partial in a crowded uni-app canvas', () => {
        const { context } = makeContext();
        Object.assign(context.canvas, {
            width: 344,
            height: 680,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 344, height: 680 }),
            setPointerCapture: vi.fn(),
            releasePointerCapture: vi.fn(),
            hasPointerCapture: () => false,
        });
        const engine = new CanvasEngine(context, {
            mount: () => () => {},
            update: vi.fn(),
            pickFiles: vi.fn(),
            setOverlayVisible: vi.fn(),
            destroy: vi.fn(),
        });
        const onChange = vi.fn();
        const options = ['Day', 'Week', 'Month'];
        const node = (type: VNode['type'], props: Record<string, unknown>): VNode => ({
            type,
            key: null,
            props,
            children: [],
        });
        const tree = (value: string): VNode[] => [
            node('rect', { width: 344, height: 680, color: '#eaf2ff' }),
            node('glassSlider', { x: 16, y: 180, width: 280, value: 40 }),
            node('glassSwitch', { x: 16, y: 230, checked: false }),
            node('glassTabs', { x: 16, y: 315, width: 240, value, options, onChange }),
            node('glassRadio', { x: 16, y: 380, options }),
            node('glassCheckbox', { x: 16, y: 430, options }),
            node('glassCard', { x: 16, y: 480, width: 200, height: 80 }),
            node('glassInput', { x: 16, y: 605, width: 280 }),
        ];
        engine.setStaticCacheEnabled(true);
        engine.update(tree('Day'));
        engine.render();
        Object.assign(context, {
            shadowColor: 'rgba(0, 0, 0, 0)',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
        });
        const event: CanvasPointerEvent = {
            currentTarget: context.canvas,
            clientX: 220,
            clientY: 333,
            pointerId: 1,
            pointerType: 'touch',
            preventDefault: vi.fn(),
        };
        engine.pointerDown(event);
        engine.pointerUp(event);
        expect(onChange).toHaveBeenCalledWith('Month');
        engine.update(tree('Month'));
        engine.render();

        expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(344 * 680 * 0.4);
        engine.destroy();
    });

    it('partially repaints a glass tabs active color change without rebuilding hit geometry', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassTabs',
                    key: 'tabs',
                    props: { x: 40, y: 200, width: 200, options: ['A', 'B'], value: 'A' },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        Object.assign(context, {
            shadowColor: 'rgba(0, 0, 0, 0)',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
        });
        const hitRevision = root.hitRevision;
        root.children[0].setProps({ activeColor: '#abcdef' });
        renderer.render(context, root);
        expect(root.hitRevision).toBe(hitRevision);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
    });

    it('includes the old and dragged glass tab lens and shadow at high pixel ratio', () => {
        const { context } = makeContext();
        context.canvas.width = 2000;
        context.canvas.height = 1600;
        context.getTransform = () => ({ a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }) as DOMMatrix;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassTabs',
                    key: 'tabs',
                    props: {
                        x: 100,
                        y: 100,
                        width: 240,
                        height: 40,
                        options: ['A', 'B', 'C'],
                        value: 'A',
                        _glassDragPosition: 0,
                    },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        Object.assign(context, {
            shadowColor: 'rgba(0, 0, 0, 0)',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
        });
        vi.mocked(context.clearRect).mockClear();
        root.children[0].setProps({ _glassDragPosition: 3, _hoverProgress: 1 });
        renderer.render(context, root);

        const [x, y, width, height] = vi.mocked(context.clearRect).mock.calls[0];
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(x).toBeLessThanOrEqual((100 + 40 - 37 * 1.188) * 2 - 25);
        expect(x + width).toBeGreaterThanOrEqual((100 + 3 * 80 + 40 + 37 * 1.188) * 2 + 25);
        expect(y).toBeLessThanOrEqual((100 + 20 - 17 * 1.188 - 1) * 2 - 25);
        expect(y + height).toBeGreaterThanOrEqual((100 + 20 + 17 * 1.188) * 2 + 25);
    });

    it('repaints the glass tab backdrop when another control touches its extended lens', () => {
        const { context } = makeContext();
        context.canvas.width = 1000;
        context.canvas.height = 800;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'switch',
                    key: 'switch',
                    props: { x: 400, y: 205, width: 10, height: 10, checked: false },
                    children: [],
                },
                {
                    type: 'glassTabs',
                    key: 'tabs',
                    props: {
                        x: 100,
                        y: 200,
                        width: 240,
                        options: ['A', 'B', 'C'],
                        value: 'A',
                    },
                    children: [],
                },
            ],
            () => {},
        );
        root.children[1].setProps({ _glassDragPosition: 3, _hoverProgress: 1 });
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        Object.assign(context, {
            shadowColor: 'rgba(0, 0, 0, 0)',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
        });
        vi.mocked(context.clearRect).mockClear();
        root.children[0].setProps({ checked: true });
        renderer.render(context, root);

        const [x, , width] = vi.mocked(context.clearRect).mock.calls[0];
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(x).toBeLessThanOrEqual(75);
        expect(x + width).toBeGreaterThanOrEqual(445);
    });

    it('keeps glass input focus, typing and clearing partial in a crowded uni-app canvas', () => {
        const { context } = makeContext();
        context.canvas.width = 344;
        context.canvas.height = 680;
        context.font = '10px sans-serif';
        context.measureText = measureInk;
        const bridge = new UniInputBridge();
        const engine = new CanvasEngine(context, bridge);
        const onChange = vi.fn();
        const options = ['Day', 'Week', 'Month'];
        const node = (type: VNode['type'], props: Record<string, unknown>): VNode => ({
            type,
            key: null,
            props,
            children: [],
        });
        const tree = (value: string): VNode[] => [
            node('rect', { width: 344, height: 680, color: '#eaf2ff' }),
            node('glassSlider', { x: 16, y: 180, width: 280, value: 40 }),
            node('glassSwitch', { x: 16, y: 230, checked: false }),
            node('glassTabs', { x: 16, y: 315, width: 240, value: 'Day', options }),
            node('glassRadio', { x: 16, y: 380, options }),
            node('glassCheckbox', { x: 16, y: 430, options }),
            node('glassCard', { x: 16, y: 480, width: 200, height: 80 }),
            node('glassInput', { x: 16, y: 605, width: 280, value, clearable: true, onChange }),
        ];
        engine.setStaticCacheEnabled(true);
        engine.update(tree('canvas-ui'));
        engine.render();
        const entry = bridge.entries()[0];
        const resetContext = () =>
            Object.assign(context, {
                font: '10px sans-serif',
                shadowColor: 'rgba(0, 0, 0, 0)',
                shadowBlur: 0,
                shadowOffsetX: 0,
                shadowOffsetY: 0,
            });
        for (const [value, cursor] of [
            ['canvas-ui+', 10],
            ['', 0],
        ] as const) {
            resetContext();
            if (value) entry.events.focus();
            entry.events.input(value, cursor);
            engine.update(tree(value));
            engine.render();
            expect(onChange).toHaveBeenLastCalledWith(value);
            expect(engine.renderer.getLastRenderStats()?.mode).toBe('partial');
            expect(engine.renderer.getLastRenderStats()!.paintPixels).toBeLessThan(344 * 680 * 0.2);
        }
        engine.destroy();
    });

    it('includes an extended glass input clear glyph when its visibility changes', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        context.font = '10px sans-serif';
        context.measureText = () =>
            ({
                width: 80,
                actualBoundingBoxLeft: 40,
                actualBoundingBoxRight: 40,
                actualBoundingBoxAscent: 50,
                actualBoundingBoxDescent: 50,
            }) as TextMetrics;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassInput',
                    key: 'input',
                    props: { x: 200, y: 200, width: 8, value: 'A', clearable: true },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        Object.assign(context, {
            font: '10px sans-serif',
            shadowColor: 'rgba(0, 0, 0, 0)',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
        });
        vi.mocked(context.clearRect).mockClear();
        root.children[0].setProps({ value: '' });
        renderer.render(context, root);

        const [x, y, width, height] = vi.mocked(context.clearRect).mock.calls[0];
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(x).toBeLessThanOrEqual(162);
        expect(x + width).toBeGreaterThanOrEqual(242);
        expect(y).toBeLessThanOrEqual(167);
        expect(y + height).toBeGreaterThanOrEqual(267);
    });

    it('falls back safely when a changed clear glyph cannot be measured', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        context.font = '10px sans-serif';
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassInput',
                    key: 'input',
                    props: { x: 100, y: 100, value: 'A', clearable: true },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        const resetContext = () =>
            Object.assign(context, {
                font: '10px sans-serif',
                shadowColor: 'rgba(0, 0, 0, 0)',
                shadowBlur: 0,
                shadowOffsetX: 0,
                shadowOffsetY: 0,
            });
        resetContext();
        root.children[0].setProps({ value: 'AB' });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        resetContext();
        root.children[0].setProps({ value: '' });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('does not let a zero-width glass input prevent unrelated partial repainting', () => {
        const { context } = makeContext();
        context.canvas.width = 500;
        context.canvas.height = 500;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'glassInput',
                    key: 'input',
                    props: { x: 100, y: 100, width: 0 },
                    children: [],
                },
                {
                    type: 'button',
                    key: 'button',
                    props: { x: 40, y: 300, width: 120, height: 40, pressed: false },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[1].setProps({ pressed: true });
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

    it('repaints a linear progress update including its old and new labels', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 800;
        context.measureText = (text: string) => measureInk(text);
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'progress',
                    key: 'progress',
                    props: { x: 20, y: 200, width: 280, value: 100, showText: true },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        vi.mocked(context.clearRect).mockClear();
        root.children[0].setProps({ value: 9 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        const [left, top, width, height] = vi.mocked(context.clearRect).mock.calls[0];
        expect(left).toBeLessThanOrEqual(20);
        expect(top).toBeLessThanOrEqual(198);
        expect(left + width).toBeGreaterThanOrEqual(20 + 280 + 8 + 32);
        expect(top + height).toBeGreaterThanOrEqual(214);
        expect(renderer.getLastRenderStats()!.paintPixels).toBeLessThan(800 * 800 * 0.02);

        root.children[0].setProps({ width: 300 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('falls back for circular progress and unavailable label metrics', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 800;
        const root = new SceneNode('root');
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        root.syncChildren(
            [
                {
                    type: 'progress',
                    key: 'progress',
                    props: { value: 40, showText: true },
                    children: [],
                },
            ],
            () => {},
        );
        renderer.render(context, root);
        root.children[0].setProps({ value: 41 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');

        root.children[0].setProps({ showText: false });
        renderer.render(context, root);
        root.children[0].setProps({ value: 42 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');

        root.children[0].setProps({ type: 'circle' });
        renderer.render(context, root);
        root.children[0].setProps({ value: 43 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('repaints a slider, progress bar, and shared value text locally together', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 1400;
        context.measureText = (text: string) => measureInk(text);
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'text',
                    key: 'text',
                    props: { x: 16, y: 132, text: 'Volume: 40', _textWidth: 80, _textHeight: 16 },
                    children: [],
                },
                {
                    type: 'slider',
                    key: 'slider',
                    props: { x: 16, y: 164, width: 280, value: 40 },
                    children: [],
                },
                {
                    type: 'progress',
                    key: 'progress',
                    props: { x: 16, y: 352, width: 280, value: 40, showText: true },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].setProps({ text: 'Volume: 41' });
        root.children[1].setProps({ value: 41 });
        root.children[2].setProps({ value: 41 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(renderer.getLastRenderStats()!.paintPixels).toBeLessThan(800 * 1400 * 0.05);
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

    it('partially repaints changed worker custom bitmaps and preserves geometry fallbacks', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'customDraw',
                    key: 'custom',
                    props: {
                        x: 400,
                        y: 300,
                        width: 100,
                        height: 80,
                        _workerDrawBitmap: {},
                    },
                    children: [],
                },
                {
                    type: 'slider',
                    key: 'slider',
                    props: { x: 20, y: 20, width: 160, value: 30 },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        vi.mocked(context.clearRect).mockClear();
        const bitmap = {};
        root.children[0].setProps({ _workerDrawBitmap: bitmap });
        root.children[1].setProps({ value: 40 });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(renderer.getLastRenderStats()?.paintPixels).toBeLessThan(20000);
        expect(context.drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 100, 80);
        expect(
            vi
                .mocked(context.clearRect)
                .mock.calls.some(
                    ([x, y, width, height]) =>
                        x <= 400 && y <= 300 && x + width >= 500 && y + height >= 380,
                ),
        ).toBe(true);

        root.children[0].setProps({ width: 110, _workerDrawBitmap: {} });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
    });

    it('includes transformed worker custom bitmap bounds in the partial frame', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'group',
                    key: 'group',
                    props: { x: 200, y: 200, rotation: Math.PI / 2 },
                    children: [
                        {
                            type: 'customDraw',
                            key: 'custom',
                            props: {
                                x: 10,
                                y: 15,
                                width: 100,
                                height: 80,
                                _workerDrawBitmap: {},
                            },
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
        vi.mocked(context.clearRect).mockClear();
        root.children[0].children[0].setProps({ _workerDrawBitmap: {} });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('partial');
        expect(
            vi
                .mocked(context.clearRect)
                .mock.calls.some(
                    ([x, y, width, height]) =>
                        x <= 105 && y <= 210 && x + width >= 185 && y + height >= 310,
                ),
        ).toBe(true);
    });

    it('keeps unrestricted custom callbacks on the full redraw path', () => {
        const { context } = makeContext();
        context.canvas.width = 800;
        context.canvas.height = 600;
        const root = new SceneNode('root');
        root.syncChildren(
            [
                {
                    type: 'customDraw',
                    key: 'custom',
                    props: { x: 400, y: 300, width: 100, height: 80, draw: () => {} },
                    children: [],
                },
            ],
            () => {},
        );
        const renderer = new CanvasRenderer();
        renderer.setStaticCacheEnabled(true);
        renderer.render(context, root);
        root.children[0].setProps({ draw: () => {} });
        renderer.render(context, root);
        expect(renderer.getLastRenderStats()?.mode).toBe('full');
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
