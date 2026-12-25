import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    createUniFrameScheduler,
    getTouchPoint,
    getUniPixelRatio,
    isUniWeixinGlassSupported,
    registerUniGlassSurface,
    touchCoordinates,
    UniInputBridge,
    type CanvasContext,
    type UniTouchEvent,
} from '../uniapp/runtime';
import { createUniCanvasExport } from '../uniapp/canvas-export';
import { message } from '../uniapp/apis';
import { registerUniAppMessageHost, uniAppMessages } from '../uniapp/message';
import { CanvasEngine } from '../engine';
import { h, type Component } from 'vue';
import {
    Carousel,
    CarouselItem,
    Collapse,
    CollapseItem,
    GlassButton,
    GlassCard,
    GlassCheckbox,
    GlassInput,
    GlassRadio,
    GlassSlider,
    GlassSwitch,
    GlassTabs,
    Grid,
    GridItem,
    Image,
    Progress,
    TabItem,
    Tabs,
    Text,
} from '../uniapp/components';
import { compileVueChildren } from '../uniapp/compile';
import { getCanvasImage, registerCanvasImageProvider, subscribeCanvasImage } from '../image-assets';
import { UniAppImageProvider } from '../uniapp/image-assets';
import { uniScrollRegions } from '../uniapp/scroll-regions';
import { createUniTouchScroll } from '../uniapp/touch-scroll';
import { SceneNode } from '../scene';
import { createUniCarouselBindings } from '../uniapp/carousel-bindings';
import { createUniNativeInputEvents } from '../uniapp/input-events';
import { withMiniProgramInputFontFamily } from '../uniapp/input-font';
import { createCarouselController } from '../components/Carousel/controller';
import { drawImage } from '../components/Image/image';
import { drawProgress } from '../components/Progress';
import { drawTabs } from '../components/Tabs';
import { advanceCarousels } from '../engine/carousel';
import { prepareGlassSurface } from '../glass-components/GlassButton/logic';
import { drawGlassButton } from '../glass-components/GlassButton';
import {
    createUniOffscreenCanvas,
    isUniOffscreenCanvasSupported,
} from '../uniapp/offscreen-canvas';
import { EngineState } from '../engine/state';
import type { EngineCore } from '../engine/state';
import type {
    CanvasPointerEvent,
    InputEvents,
    InputLayout,
    TextControlProps,
    VNode,
} from '../types';

afterEach(() => {
    message.destroy();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe('UniApp runtime adapter', () => {
    it('uses the native frame scheduler as a pair and normalizes invalid timestamps', () => {
        const cancel = vi.fn();
        const context: CanvasContext = {
            getContext: () => null,
            requestAnimationFrame: vi.fn((callback) => {
                callback(Number.NaN);
                return 42;
            }),
            cancelAnimationFrame: cancel,
        };
        const scheduler = createUniFrameScheduler(context);
        const callback = vi.fn();
        const now = vi.spyOn(Date, 'now').mockReturnValue(123);
        expect(scheduler.requestAnimationFrame?.(callback)).toBe(42);
        expect(callback).toHaveBeenCalledWith(123);
        scheduler.cancelAnimationFrame?.(42);
        expect(cancel).toHaveBeenCalledWith(42);
        expect(createUniFrameScheduler({ getContext: () => null })).toEqual({});
        expect(
            createUniFrameScheduler({
                getContext: () => null,
                requestAnimationFrame: context.requestAnimationFrame,
            }),
        ).toEqual({});
        now.mockRestore();
    });

    it('exports the current canvas using the native data URL and Blob methods', async () => {
        const blob = new Blob(['image'], { type: 'image/jpeg' });
        const context: CanvasContext = {
            getContext: () => null,
            toDataURL: vi.fn(() => 'data:image/png;base64,abc'),
            toBlob: vi.fn((callback) => callback(blob)),
        };
        const handle = createUniCanvasExport(() => context);

        expect(handle.toDataURL()).toBe('data:image/png;base64,abc');
        expect(context.toDataURL).toHaveBeenCalledWith();
        expect(handle.toDataURL('image/png')).toBe('data:image/png;base64,abc');
        await expect(handle.toBlob('image/jpeg', 0.8)).resolves.toBe(blob);
        expect(context.toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.8);
        await expect(handle.toBlob({ type: 'image/jpeg', quality: 0.5 })).resolves.toBe(blob);
        expect(context.toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.5);
    });

    it('reports uninitialized, unsupported, or failed canvas exports', async () => {
        const uninitialized = createUniCanvasExport(() => null);
        expect(() => uninitialized.toDataURL()).toThrow('not initialized');
        await expect(uninitialized.toBlob()).rejects.toThrow('not initialized');

        const context: CanvasContext = { getContext: () => null };
        const handle = createUniCanvasExport(() => context);
        expect(() => handle.toDataURL('image/jpeg')).toThrow('format and quality');
        expect(() => handle.toDataURL(undefined, 0.8)).toThrow('format and quality');
        expect(() => handle.toDataURL({ width: 10 })).toThrow('size and pixelRatio');
        await expect(handle.toBlob({ pixelRatio: 2 })).rejects.toThrow('size and pixelRatio');
        expect(() => handle.toDataURL()).toThrow('not supported');
        await expect(handle.toBlob()).rejects.toThrow('not supported');
        context.toBlob = (callback) => callback(null);
        await expect(handle.toBlob()).rejects.toThrow('Canvas image export failed');
        context.toDataURL = () => 'data:image/jpeg;base64,abc';
        expect(handle.toDataURL()).toBe('data:image/jpeg;base64,abc');
        expect(() => handle.toDataURL('image/png')).toThrow('requested PNG format');
        context.toBlob = () => {
            throw new Error('native export error');
        };
        await expect(handle.toBlob()).rejects.toThrow('native export error');
    });

    it('provides stable touch regions for enabled sliders only when touch dragging is enabled', () => {
        const scene = new SceneNode('root');
        const slider = new SceneNode('slider', { x: 10, y: 20, width: 120 });
        const glass = new SceneNode('glassSlider', { x: 30, y: 60, width: 140, height: 24 });
        const disabled = new SceneNode('slider', { disabled: true });
        const hidden = new SceneNode('glassSlider', { visible: false });
        for (const node of [slider, glass, disabled, hidden]) {
            node.parent = scene;
            scene.children.push(node);
        }

        const regions = uniScrollRegions(scene, true);
        expect(regions).toHaveLength(2);
        expect(regions[0].layout).toMatchObject({
            width: 120,
            height: 32,
            transform: [1, 0, 0, 1, 10, 20],
        });
        expect(regions[1].layout).toMatchObject({
            width: 140,
            height: 24,
            transform: [1, 0, 0, 1, 30, 60],
        });
        expect(new Set(regions.map((region) => region.id)).size).toBe(2);
        expect(uniScrollRegions(scene, true).map((region) => region.id)).toEqual(
            regions.map((region) => region.id),
        );
        expect(uniScrollRegions(scene, false)).toEqual([]);
    });

    it.each(['slider', 'glassSlider'] as const)(
        'routes native %s touches through to dragging',
        (type) => {
            const onChange = vi.fn();
            const canvas = {
                width: 200,
                height: 100,
                getBoundingClientRect: () => ({ left: 20, top: 30, width: 200, height: 100 }),
                setPointerCapture: vi.fn(),
                hasPointerCapture: () => true,
                releasePointerCapture: vi.fn(),
            };
            const context = { canvas } as unknown as CanvasRenderingContext2D;
            const engine = new CanvasEngine(context, new UniInputBridge());
            engine.update([
                {
                    type,
                    key: null,
                    props: { x: 10, y: 10, width: 120, value: 0, onChange },
                    children: [],
                },
            ]);
            expect(uniScrollRegions(engine.scene, true)).toHaveLength(1);
            const gesture = createUniTouchScroll(() => engine);
            const event = (x: number): CanvasPointerEvent => ({
                currentTarget: canvas,
                clientX: x + 20,
                clientY: 56,
                pointerId: 1,
                pointerType: 'touch',
                preventDefault: vi.fn(),
            });
            gesture.down(event(18));
            gesture.move(event(70));
            gesture.up(event(122));
            expect(onChange.mock.calls.map(([value]) => value)).toEqual([50, 100]);
            engine.destroy();
        },
    );

    it.each(['slider', 'glassSlider'] as const)(
        'keeps native %s taps without dragging when touch is disabled',
        (type) => {
            const onChange = vi.fn();
            const canvas = {
                width: 200,
                height: 100,
                getBoundingClientRect: () => ({ left: 20, top: 30, width: 200, height: 100 }),
                setPointerCapture: vi.fn(),
                hasPointerCapture: () => true,
                releasePointerCapture: vi.fn(),
            };
            const engine = new CanvasEngine(
                { canvas } as unknown as CanvasRenderingContext2D,
                new UniInputBridge(),
            );
            engine.update([
                {
                    type,
                    key: null,
                    props: { x: 10, y: 10, width: 120, value: 0, onChange },
                    children: [],
                },
            ]);
            expect(uniScrollRegions(engine.scene, false)).toEqual([]);
            const event = (x: number): CanvasPointerEvent => ({
                currentTarget: canvas,
                clientX: x + 20,
                clientY: 56,
                pointerId: 1,
                pointerType: 'touch',
                touchDragEnabled: false,
                preventDefault: vi.fn(),
            });
            engine.pointerDown(event(70));
            engine.pointerMove(event(122));
            engine.pointerUp(event(122));
            expect(onChange.mock.calls.map(([value]) => value)).toEqual([50]);
            engine.destroy();
        },
    );

    it('draws WeChat glass shadows from rounded paths instead of image bounds', () => {
        const gradient = { addColorStop: vi.fn() };
        const layers: Array<{
            roundRect: ReturnType<typeof vi.fn>;
            fill: ReturnType<typeof vi.fn>;
            globalCompositeOperation: string;
        }> = [];
        const createOffscreenCanvas = vi.fn(
            ({ width, height }: { width: number; height: number }) => {
                const layer = {
                    setTransform: vi.fn(),
                    clearRect: vi.fn(),
                    save: vi.fn(),
                    restore: vi.fn(),
                    beginPath: vi.fn(),
                    roundRect: vi.fn(),
                    clip: vi.fn(),
                    fillRect: vi.fn(),
                    stroke: vi.fn(),
                    fill: vi.fn(),
                    globalCompositeOperation: 'source-over',
                    createLinearGradient: () => gradient,
                    createRadialGradient: () => gradient,
                };
                layers.push(layer);
                return { width, height, getContext: () => layer };
            },
        );
        vi.stubGlobal('uni', {
            getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin', platform: 'ios' }),
            createOffscreenCanvas,
        });
        const shadowsAtDraw: Array<{ color: string; blur: number }> = [];
        const target = {
            canvas: { width: 0, height: 0 },
            shadowColor: '',
            shadowBlur: 0,
            getTransform: () => ({ a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }),
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            drawImage: vi.fn(() =>
                shadowsAtDraw.push({ color: target.shadowColor, blur: target.shadowBlur }),
            ),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        const unregister = registerUniGlassSurface(context);

        drawGlassButton(context, { width: 120, height: 40, borderRadius: 20 });
        expect(layers[1].roundRect).toHaveBeenCalledWith(0, 0, 120, 40, 20);
        expect(layers[1].fill).toHaveBeenCalledTimes(2);
        expect(layers[1].globalCompositeOperation).toBe('destination-out');
        expect(shadowsAtDraw).toEqual([
            { color: 'rgba(0, 0, 0, 0)', blur: 0 },
            { color: 'rgba(0, 0, 0, 0)', blur: 0 },
        ]);
        drawGlassButton(context, { width: 20, height: 20, borderRadius: 10 });
        expect(createOffscreenCanvas).toHaveBeenCalledTimes(2);
        expect(layers[1].roundRect).toHaveBeenLastCalledWith(0, 0, 20, 20, 10);
        drawGlassButton(context, { width: 20, height: 20, frosted: true });
        expect(layers[1].fill).toHaveBeenCalledTimes(4);
        expect(target.drawImage).toHaveBeenCalledTimes(5);
        drawGlassButton(context, { width: 1_000_000, height: 10 });
        const shadowCanvas = createOffscreenCanvas.mock.results[1].value;
        expect(shadowCanvas.width).toBeLessThanOrEqual(8192);
        expect(shadowCanvas.width * shadowCanvas.height).toBeLessThanOrEqual(4_000_000);
        unregister?.();
    });

    it('renders every public glass component with the WeChat offscreen surface', () => {
        const gradient = { addColorStop: vi.fn() };
        const createContext = (canvas: { width: number; height: number }) => {
            const methods = new Map<PropertyKey, ReturnType<typeof vi.fn>>();
            const context = new Proxy(
                {
                    canvas,
                    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
                    measureText: (text: string) => ({
                        width: text.length * 8,
                        actualBoundingBoxAscent: 8,
                        actualBoundingBoxDescent: 2,
                    }),
                    createLinearGradient: () => gradient,
                    createRadialGradient: () => gradient,
                },
                {
                    get(target, property, receiver) {
                        if (Reflect.has(target, property))
                            return Reflect.get(target, property, receiver);
                        if (!methods.has(property)) methods.set(property, vi.fn());
                        return methods.get(property);
                    },
                },
            );
            return context as unknown as CanvasRenderingContext2D;
        };
        const createOffscreenCanvas = vi.fn(
            ({ width, height }: { width: number; height: number }) => {
                const contextRef: { current?: CanvasRenderingContext2D } = {};
                const canvas = {
                    width,
                    height,
                    getContext: () => contextRef.current,
                };
                contextRef.current = createContext(canvas);
                return canvas;
            },
        );
        vi.stubGlobal('uni', {
            getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin', platform: 'ios' }),
            createOffscreenCanvas,
        });
        vi.stubGlobal('OffscreenCanvas', undefined);

        const context = createContext({ width: 800, height: 600 });
        const unregister = registerUniGlassSurface(context);
        const nodes = compileVueChildren([
            h(GlassButton, { text: 'Button', width: 120, height: 40 }),
            h(GlassCard, { width: 120, height: 80 }),
            h(GlassInput, { width: 160, value: 'Input' }),
            h(GlassSlider, { width: 160, value: 40 }),
            h(GlassSwitch, { checked: true }),
            h(GlassTabs, { options: ['Day', 'Week'], value: 'Day' }),
            h(GlassRadio, { options: ['A', 'B'], value: 'A' }),
            h(GlassCheckbox, { options: ['A', 'B'], value: ['A'] }),
        ]);
        const engine = new CanvasEngine(context, new UniInputBridge());
        engine.update(nodes);

        expect(engine.scene.children.map((node) => node.type)).toEqual([
            'glassButton',
            'glassCard',
            'glassInput',
            'glassSlider',
            'glassSwitch',
            'glassTabs',
            'glassRadio',
            'glassCheckbox',
        ]);
        expect(() => engine.renderer.render(context, engine.scene)).not.toThrow();
        expect(createOffscreenCanvas).toHaveBeenCalledWith({ type: '2d', width: 1, height: 1 });

        engine.destroy();
        unregister?.();
    });

    it('creates a WeChat offscreen 2D canvas at the requested size', () => {
        const canvas = { width: 17, height: 9 };
        const createOffscreenCanvas = vi.fn(() => canvas);
        vi.stubGlobal('uni', {
            getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin', platform: 'ios' }),
            createOffscreenCanvas,
        });

        expect(isUniOffscreenCanvasSupported()).toBe(true);
        expect(createUniOffscreenCanvas(17, 9)).toBe(canvas);
        expect(createOffscreenCanvas).toHaveBeenCalledWith({ type: '2d', width: 17, height: 9 });
    });

    it('reports an unavailable or unsupported offscreen canvas', () => {
        vi.stubGlobal('uni', undefined);
        expect(isUniOffscreenCanvasSupported()).toBe(false);
        expect(() => createUniOffscreenCanvas(1, 1)).toThrow('unavailable');

        vi.stubGlobal('uni', { getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin' }) });
        expect(isUniOffscreenCanvasSupported()).toBe(false);
        expect(() => createUniOffscreenCanvas(1, 1)).toThrow('unavailable');

        vi.stubGlobal('uni', {
            getSystemInfoSync: () => ({ uniPlatform: 'mp-alipay' }),
            createOffscreenCanvas: vi.fn(),
        });
        expect(isUniOffscreenCanvasSupported()).toBe(false);
        expect(() => createUniOffscreenCanvas(1, 1)).toThrow('unavailable');
    });

    it('reports a missing 2D context in WeChat DevTools', () => {
        vi.stubGlobal('uni', {
            getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin', platform: 'devtools' }),
            createOffscreenCanvas: () => ({ getContext: () => null }),
        });
        expect(() => createUniOffscreenCanvas(1, 1)).toThrow('2D context is unavailable');
    });

    it('uses the underlying 2D canvas for WeChat DevTools glass surfaces', () => {
        const layer = { setTransform: vi.fn(), clearRect: vi.fn() };
        const underlyingCanvas = {
            width: 1,
            height: 1,
            getContext: vi.fn(() => layer),
        };
        const createOffscreenCanvas = vi.fn(() => ({
            getContext: () => ({ canvas: underlyingCanvas }),
        }));
        vi.stubGlobal('uni', {
            getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin', platform: 'devtools' }),
            createOffscreenCanvas,
        });
        const context = {
            canvas: {},
            getTransform: () => ({ a: 1, b: 0, c: 0, d: 1 }),
        } as CanvasRenderingContext2D;
        const unregister = registerUniGlassSurface(context);
        const surface = prepareGlassSurface(context, 120, 40);
        expect(surface.canvas).toBe(underlyingCanvas);
        expect(createOffscreenCanvas).toHaveBeenCalledWith({ type: '2d', width: 1, height: 1 });
        expect(underlyingCanvas.getContext).toHaveBeenCalledWith('2d');
        unregister?.();
    });

    it.each(['ios', 'android'])('uses the WeChat offscreen canvas on %s', (platform) => {
        const layer = { setTransform: vi.fn(), clearRect: vi.fn() };
        const createOffscreenCanvas = vi.fn(() => ({
            width: 1,
            height: 1,
            getContext: () => layer,
        }));
        vi.stubGlobal('uni', {
            getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin', platform }),
            createOffscreenCanvas,
        });
        vi.stubGlobal('OffscreenCanvas', undefined);
        const context = {
            canvas: {},
            getTransform: () => ({ a: 1, b: 0, c: 0, d: 1 }),
        } as CanvasRenderingContext2D;
        expect(isUniWeixinGlassSupported()).toBe(true);
        const unregister = registerUniGlassSurface(context);
        const surface = prepareGlassSurface(context, 120, 40);
        expect(surface).toMatchObject({ width: 240, height: 80 });
        expect(surface.canvas).toBe(createOffscreenCanvas.mock.results[0].value);
        expect(createOffscreenCanvas).toHaveBeenCalledWith({ type: '2d', width: 1, height: 1 });
        unregister?.();
        expect(() => prepareGlassSurface(context, 120, 40)).toThrow('OffscreenCanvas');
    });

    it('does not use the WeChat glass surface factory on Web or other mini programs', () => {
        const createOffscreenCanvas = vi.fn();
        for (const uniPlatform of ['web', 'mp-alipay', 'app']) {
            vi.stubGlobal('uni', {
                getSystemInfoSync: () => ({ uniPlatform }),
                createOffscreenCanvas,
            });
            expect(isUniWeixinGlassSupported()).toBe(false);
            expect(registerUniGlassSurface({} as CanvasRenderingContext2D)).toBeUndefined();
        }
        expect(createOffscreenCanvas).not.toHaveBeenCalled();
    });

    it.each(['input', 'glassInput'] as const)(
        'exposes the %s clear action without accessibility mode',
        (type) => {
            const bridge = new UniInputBridge();
            const engine = new CanvasEngine(
                { canvas: { width: 300, height: 100 } } as CanvasRenderingContext2D,
                bridge,
            );
            const onChange = vi.fn();
            const input = (extra: Record<string, unknown> = {}) => ({
                type,
                key: null,
                props: { placeholder: 'Name', defaultValue: 'Ada', clearable: true, onChange, ...extra },
                children: [],
            });
            engine.update([input()]);
            const id = bridge.entries()[0].id;
            const clear = bridge.accessibilitySnapshot().controls.find((item) => item.label === 'Clear Name');
            expect(clear).toBeDefined();
            clear?.activate?.();
            expect(onChange).toHaveBeenLastCalledWith('');
            expect(bridge.entry(id)).toMatchObject({ props: { value: '' }, focus: true });
            expect(bridge.accessibilitySnapshot().controls).toHaveLength(0);

            bridge.entry(id)?.events.input('Grace', 5);
            expect(bridge.accessibilitySnapshot().controls).toHaveLength(1);
            engine.update([input({ readOnly: true })]);
            expect(bridge.accessibilitySnapshot().controls).toHaveLength(0);
            engine.update([input({ disabled: true })]);
            expect(bridge.accessibilitySnapshot().controls).toHaveLength(0);
            engine.destroy();
        },
    );

    it('binds carousel controllers to the shared canvas engine and releases them', () => {
        const controller = createCarouselController();
        const onChange = vi.fn();
        const nodes = compileVueChildren(
            h(Carousel as Component, {
                controller, autoplay: false, transitionDuration: 0, onChange,
            }, () => [h(CarouselItem), h(CarouselItem)]),
        );
        const engine = new CanvasEngine(
            { canvas: { width: 100, height: 100 } } as CanvasRenderingContext2D,
            new UniInputBridge(),
        );
        engine.update(nodes);
        const bindings = createUniCarouselBindings('test-canvas', () => engine);
        bindings.sync(nodes);
        controller.next();
        expect(onChange).toHaveBeenLastCalledWith(1);
        bindings.destroy();
        expect(() => controller.next()).toThrow('not attached');
        engine.destroy();
    });

    it('applies Carousel template attributes and handles vertical controls', () => {
        const onChange = vi.fn();
        const nodes = compileVueChildren(
            h(
                Carousel as Component,
                {
                    width: 100,
                    height: 100,
                    'default-active-index': 1,
                    'transition-duration': 0,
                    'show-arrows': '',
                    'show-dots': false,
                    'arrow-color': '#123456',
                    'dot-color': '#abcdef',
                    'active-dot-color': '#654321',
                    vertical: '',
                    autoplay: false,
                    loop: false,
                    onChange,
                },
                () => [h(CarouselItem), h(CarouselItem)],
            ),
        );
        const canvas = {
            width: 100,
            height: 100,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
            hasPointerCapture: () => false,
            setPointerCapture: () => {},
        } as unknown as HTMLCanvasElement;
        const engine = new CanvasEngine(
            { canvas } as CanvasRenderingContext2D,
            new UniInputBridge(),
        );
        engine.update(nodes);
        const carousel = engine.scene.children[0];
        expect(carousel.props).toMatchObject({
            _activeIndex: 1,
            transitionDuration: 0,
            showArrows: true,
            showDots: false,
            arrowColor: '#123456',
            dotColor: '#abcdef',
            activeDotColor: '#654321',
            vertical: true,
            autoplay: false,
            loop: false,
        });
        const state = new EngineState();
        const core = { scene: engine.scene } as EngineCore;
        advanceCarousels(core, state, 0);
        expect(advanceCarousels(core, state, 5000)).toBe(false);
        expect(onChange).not.toHaveBeenCalled();
        const click = (clientY: number) => {
            const event = {
                currentTarget: canvas,
                clientX: 50,
                clientY,
                pointerId: 1,
                preventDefault: vi.fn(),
            };
            engine.pointerDown(event);
            engine.pointerUp(event);
        };
        click(22);
        expect(onChange).toHaveBeenLastCalledWith(0);
        expect(carousel.props._activeIndex).toBe(0);
        click(78);
        expect(carousel.props._activeIndex).toBe(1);
        click(78);
        expect(onChange).toHaveBeenCalledTimes(2);
        engine.destroy();
    });

    it('uses mapped Carousel autoplay timing and controlled index', () => {
        const onChange = vi.fn();
        const nodes = compileVueChildren(
            h(
                Carousel as Component,
                {
                    width: 100,
                    height: 100,
                    'active-index': 0,
                    'transition-duration': 0,
                    interval: 500,
                    autoplay: '',
                    onChange,
                },
                () => [h(CarouselItem), h(CarouselItem)],
            ),
        );
        const engine = new CanvasEngine(
            { canvas: { width: 100, height: 100 } } as CanvasRenderingContext2D,
            new UniInputBridge(),
        );
        engine.update(nodes);
        const carousel = engine.scene.children[0];
        expect(carousel.props).toMatchObject({ activeIndex: 0, autoplay: true });
        const state = new EngineState();
        const core = { scene: engine.scene } as EngineCore;
        advanceCarousels(core, state, 0);
        expect(advanceCarousels(core, state, 499)).toBe(false);
        expect(advanceCarousels(core, state, 500)).toBe(true);
        expect(onChange).toHaveBeenCalledWith(1);
        expect(carousel.props._activeIndex).toBe(0);
        expect(() =>
            compileVueChildren(
                h(Carousel, {
                    width: 100,
                    height: 100,
                    activeIndex: 0,
                    'active-index': 1,
                }),
            ),
        ).toThrow('Conflicting activeIndex and active-index values.');
        engine.destroy();
    });

    it('applies Tabs template attributes, indicator width, and disabled state', () => {
        const onChange = vi.fn();
        const nodes = compileVueChildren(
            h(
                Tabs,
                {
                    width: 300,
                    height: 120,
                    'default-active-key': 'b',
                    'header-height': 30,
                    'indicator-width': 80,
                    'indicator-color': '#123456',
                    'active-color': '#abcdef',
                    onChange,
                },
                () => [
                    h(TabItem, { id: 'a', title: 'A', icon: 'home' }),
                    h(TabItem, { id: 'b', title: 'B' }),
                    h(TabItem as Component, { id: 'c', title: 'C', disabled: '' }),
                ],
            ),
        );
        const canvas = {
            width: 300,
            height: 120,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 120 }),
            hasPointerCapture: () => false,
            setPointerCapture: () => {},
        } as unknown as HTMLCanvasElement;
        const engine = new CanvasEngine(
            { canvas } as CanvasRenderingContext2D,
            new UniInputBridge(),
        );
        engine.update(nodes);
        const tabs = engine.scene.children[0];
        expect(tabs.props).toMatchObject({
            _activeKey: 'b',
            headerHeight: 30,
            indicatorWidth: 80,
            indicatorColor: '#123456',
            activeColor: '#abcdef',
        });
        expect(tabs.children[2].props.disabled).toBe(true);

        const colors: string[] = [];
        const calls = {
            canvas: {},
            fillStyle: '',
            fillRect: vi.fn(() => colors.push(calls.fillStyle)),
            fillText: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            stroke: vi.fn(),
            measureText: (text: string) => ({ width: text.length * 8 }),
        };
        const context = calls as unknown as CanvasRenderingContext2D;
        drawTabs(context, { ...tabs.props, width: 300, height: 120 });
        expect(context.fillRect).toHaveBeenLastCalledWith(110, 28, 80, 2);
        expect(colors.at(-1)).toBe('#123456');

        const click = (clientX: number) => {
            const event = {
                currentTarget: canvas,
                clientX,
                clientY: 10,
                pointerId: 1,
                preventDefault: vi.fn(),
            };
            engine.pointerDown(event);
            engine.pointerUp(event);
        };
        click(250);
        expect(onChange).not.toHaveBeenCalled();
        click(50);
        expect(onChange).toHaveBeenCalledWith('a');
        expect(tabs.props._activeKey).toBe('a');
        expect(tabs.props._tabItems).toEqual(
            expect.arrayContaining([expect.objectContaining({ title: 'A', icon: 'home' })]),
        );

        engine.update(
            compileVueChildren(
                h(Tabs, { width: 300, height: 120, 'active-key': 'b', onChange }, () => [
                    h(TabItem, { id: 'a', title: 'A', disabled: false }),
                    h(TabItem, { id: 'b', title: 'B' }),
                ]),
            ),
        );
        onChange.mockClear();
        click(50);
        expect(onChange).toHaveBeenCalledWith('a');
        expect(engine.scene.children[0].props._activeKey).toBe('b');
        expect(engine.scene.children[0].children[0].props.disabled).toBe(false);
        engine.destroy();
    });

    it('handles Collapse template attributes, accordion selection, and disabled items', () => {
        const onChange = vi.fn();
        const nodes = compileVueChildren(
            h(
                Collapse as Component,
                {
                    width: 200,
                    'default-active-keys': ['a'],
                    'header-height': 20,
                    'background-color': '#123456',
                    accordion: '',
                    onChange,
                },
                () => [
                    h(CollapseItem, { id: 'a', title: 'A', height: 30 }, () =>
                        h(Text, { text: 'Content' }),
                    ),
                    h(CollapseItem as Component, { id: 'b', title: 'B', disabled: '' }),
                    h(CollapseItem, { id: 'c', title: 'C', 'background-color': '#abcdef' }),
                ],
            ),
        );
        const canvas = {
            width: 200,
            height: 200,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
            hasPointerCapture: () => false,
            setPointerCapture: () => {},
        } as unknown as HTMLCanvasElement;
        const engine = new CanvasEngine(
            { canvas } as CanvasRenderingContext2D,
            new UniInputBridge(),
        );
        engine.update(nodes);
        const panel = engine.scene.children[0];
        expect(panel.props.accordion).toBe(true);
        expect(panel.children[0].props).toMatchObject({
            _expanded: true,
            _collapseHeaderHeight: 20,
            backgroundColor: '#123456',
        });
        expect(panel.children[1].props).toMatchObject({ y: 50, disabled: true });
        expect(panel.children[2].props.backgroundColor).toBe('#abcdef');

        const click = (clientY: number) => {
            const event = {
                currentTarget: canvas,
                clientX: 10,
                clientY,
                pointerId: 1,
                preventDefault: vi.fn(),
            };
            engine.pointerDown(event);
            engine.pointerUp(event);
        };
        click(60);
        expect(onChange).not.toHaveBeenCalled();
        click(80);
        expect(onChange).toHaveBeenCalledWith(['c']);
        expect(panel.children[0].props._expanded).toBe(false);
        expect(panel.children[2].props._expanded).toBe(true);
        engine.destroy();
    });

    it('preserves controlled Collapse keys and explicit boolean false', () => {
        const [node] = compileVueChildren(
            h(Collapse, { width: 100, 'active-keys': ['a', 'b'], accordion: false }, () => [
                h(CollapseItem, { id: 'a', title: 'A', disabled: false }),
                h(CollapseItem, { id: 'b', title: 'B' }),
            ]),
        );
        const engine = new CanvasEngine(
            { canvas: { width: 100, height: 200 } } as CanvasRenderingContext2D,
            new UniInputBridge(),
        );
        engine.update([node]);
        const panel = engine.scene.children[0];
        expect(panel.props.accordion).toBe(false);
        expect(panel.children[0].props.disabled).toBe(false);
        expect(panel.children.map((item) => item.props._expanded)).toEqual([true, true]);
        engine.destroy();
    });

    it('passes Progress template attributes through to canvas drawing', () => {
        const [node] = compileVueChildren(
            h(Progress, {
                value: 50,
                width: 100,
                height: 10,
                'border-radius': 0,
                'track-color': '#123456',
                'text-color': '#654321',
                'show-text': '',
            }),
        );
        expect(node.props).toMatchObject({
            borderRadius: 0,
            trackColor: '#123456',
            textColor: '#654321',
            showText: true,
        });
        const context = {
            canvas: {},
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            clip: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        if (typeof node.props.value !== 'number') throw new Error('Missing Progress value.');
        drawProgress(context, { ...node.props, value: node.props.value });
        expect(context.fillRect).toHaveBeenCalledWith(0, 0, 50, 10);
        expect(context.fillText).toHaveBeenCalledWith('50%', 108, 5);
        expect(context.fillStyle).toBe('#654321');

        const [circle] = compileVueChildren(
            h(Progress, {
                value: 50,
                type: 'circle',
                'stroke-width': 10,
                'show-text': false,
            }),
        );
        expect(circle.props).toMatchObject({ strokeWidth: 10, showText: false });
        expect(() =>
            compileVueChildren(h(Progress, { value: 50, borderRadius: 1, 'border-radius': 2 })),
        ).toThrow('Conflicting borderRadius and border-radius values.');
    });

    it('passes image fit and crop attributes from uni-app templates', () => {
        const nodes = compileVueChildren(
            h(Image, {
                src: 'image.png',
                width: 100,
                height: 100,
                'object-fit': 'cover',
                'object-position': { x: 25 },
            }),
        );
        expect(nodes[0].props).toMatchObject({
            objectFit: 'cover',
            objectPosition: { x: 25 },
        });
        expect(nodes[0].props).not.toHaveProperty('object-fit');
        expect(() =>
            compileVueChildren(
                h(Image, {
                    src: 'image.png',
                    width: 100,
                    height: 100,
                    objectFit: 'contain',
                    'object-fit': 'cover',
                }),
            ),
        ).toThrow('Conflicting objectFit and object-fit values.');
    });

    it.each([
        ['contain', 200, 100, [0, 25, 100, 50]],
        ['cover', 200, 100, [50, 0, 100, 100, 0, 0, 100, 100]],
        ['fill', 200, 100, [0, 0, 100, 100]],
        ['none', 200, 100, [50, 0, 100, 100, 0, 0, 100, 100]],
        ['scale-down', 200, 100, [0, 25, 100, 50]],
        ['scale-down', 20, 10, [40, 45, 20, 10]],
    ] as const)('draws uni-app images using %s fit', (fit, width, height, dimensions) => {
        const image = {
            width,
            height,
            src: '',
            onload: null,
            onerror: null,
        } as HTMLImageElement;
        const context = {
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        const unregister = registerCanvasImageProvider(
            context,
            new UniAppImageProvider(() => image),
        );
        expect(getCanvasImage('fit.png', context)).toBeNull();
        expect(image.onload).toBeTypeOf('function');
        image.onload?.call(image, new Event('load'));

        drawImage(context, { src: 'fit.png', width: 100, height: 100, objectFit: fit });
        expect(context.drawImage).toHaveBeenCalledWith(image, ...dimensions);
        unregister();
    });

    it('loads images independently for each canvas and reports failures', () => {
        const firstContext = {} as CanvasRenderingContext2D;
        const secondContext = {} as CanvasRenderingContext2D;
        const firstImage = { src: '', onload: null, onerror: null } as HTMLImageElement;
        const secondImage = { src: '', onload: null, onerror: null } as HTMLImageElement;
        const firstFactory = vi.fn(() => firstImage);
        const secondFactory = vi.fn(() => secondImage);
        const unregisterFirst = registerCanvasImageProvider(
            firstContext,
            new UniAppImageProvider(firstFactory),
        );
        const unregisterSecond = registerCanvasImageProvider(
            secondContext,
            new UniAppImageProvider(secondFactory),
        );
        const firstLoaded = vi.fn();
        const secondLoaded = vi.fn();
        const disposeFirst = subscribeCanvasImage('native.png', firstLoaded, firstContext);
        const disposeSecond = subscribeCanvasImage('native.png', secondLoaded, secondContext);

        expect(firstImage.src).toBe('native.png');
        expect(secondImage.src).toBe('native.png');
        expect(getCanvasImage('native.png', firstContext)).toBeNull();
        firstImage.onload?.call(firstImage, new Event('load'));
        expect(firstLoaded).toHaveBeenCalledWith(null);
        expect(secondLoaded).not.toHaveBeenCalled();
        expect(getCanvasImage('native.png', firstContext)).toBe(firstImage);
        expect(getCanvasImage('native.png', secondContext)).toBeNull();
        secondImage.onerror?.call(secondImage, new Event('error'));
        expect(secondLoaded).toHaveBeenCalledWith(expect.any(Error));
        expect(firstFactory).toHaveBeenCalledOnce();
        expect(secondFactory).toHaveBeenCalledOnce();

        disposeFirst();
        disposeSecond();
        unregisterFirst();
        unregisterSecond();
    });

    it('preserves browser image loading independently of uni-app images', () => {
        const context = {} as CanvasRenderingContext2D;
        const nativeImage = { src: '', onload: null, onerror: null } as HTMLImageElement;
        const unregister = registerCanvasImageProvider(
            context,
            new UniAppImageProvider(() => nativeImage),
        );
        const browserImage = {
            src: '',
            complete: false,
            naturalWidth: 10,
            onload: null as (() => void) | null,
            onerror: null as (() => void) | null,
        };
        vi.stubGlobal(
            'Image',
            class {
                constructor() {
                    return browserImage;
                }
            },
        );
        const browserLoaded = vi.fn();
        const nativeLoaded = vi.fn();
        const disposeBrowser = subscribeCanvasImage('separate.png', browserLoaded);
        const disposeNative = subscribeCanvasImage('separate.png', nativeLoaded, context);

        nativeImage.onload?.call(nativeImage, new Event('load'));
        expect(nativeLoaded).toHaveBeenCalledOnce();
        expect(browserLoaded).not.toHaveBeenCalled();
        browserImage.complete = true;
        browserImage.onload?.();
        expect(browserLoaded).toHaveBeenCalledOnce();
        expect(getCanvasImage('separate.png')).toBe(browserImage);
        expect(getCanvasImage('separate.png', context)).toBe(nativeImage);

        disposeBrowser();
        disposeNative();
        unregister();
    });

    it('resolves pixel ratio across uni-app runtime APIs', () => {
        const getWindowInfo = vi.fn(() => ({ pixelRatio: 2 }));
        const getSystemInfoSync = vi.fn(() => ({ pixelRatio: 3 }));
        vi.stubGlobal('uni', {
            getDeviceInfo: () => ({ devicePixelRatio: '2.5' }),
            getWindowInfo,
            getSystemInfoSync,
        });
        expect(getUniPixelRatio()).toBe(2.5);
        expect(getWindowInfo).not.toHaveBeenCalled();

        vi.stubGlobal('uni', { getWindowInfo, getSystemInfoSync });
        expect(getUniPixelRatio()).toBe(2);
        expect(getSystemInfoSync).not.toHaveBeenCalled();

        vi.stubGlobal('uni', {
            getDeviceInfo: () => ({ devicePixelRatio: 0 }),
            getWindowInfo: () => ({ pixelRatio: NaN }),
            getSystemInfoSync,
        });
        expect(getUniPixelRatio()).toBe(3);

        vi.stubGlobal('uni', {});
        vi.stubGlobal('devicePixelRatio', 4);
        expect(getUniPixelRatio()).toBe(4);

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        vi.stubGlobal('devicePixelRatio', undefined);
        expect(getUniPixelRatio()).toBe(1);
        expect(warn).toHaveBeenCalledOnce();
        warn.mockRestore();
    });

    it('initializes GlassTabs selection from the template default-value prop', () => {
        const nodes = compileVueChildren(
            h(GlassTabs, {
                'default-value': 'week',
                'active-color': '#722ed1',
                'font-weight': 'bold',
                options: [
                    { label: '日', value: 'day' },
                    { label: '周', value: 'week' },
                ],
            }),
        );
        const bridge = new UniInputBridge();
        const engine = new CanvasEngine(
            { canvas: { width: 200, height: 100 } } as CanvasRenderingContext2D,
            bridge,
        );
        engine.setAccessibilityEnabled(true);
        engine.update(nodes);
        expect(engine.scene.children[0].props.value).toBe('week');
        expect(engine.scene.children[0].props.activeColor).toBe('#722ed1');
        expect(engine.scene.children[0].props.fontWeight).toBe('bold');
        expect(
            bridge.accessibilitySnapshot().controls.find((control) => control.label === '周'),
        ).toMatchObject({ checked: true, pointerInteractive: false });
        engine.destroy();
        expect(() =>
            compileVueChildren(
                h(GlassTabs, {
                    'default-value': 'day',
                    defaultValue: 'week',
                    options: ['day', 'week'],
                }),
            ),
        ).toThrow('Conflicting defaultValue and default-value values.');
    });

    it('uses the default Grid height and honors explicit uni-app template values', () => {
        const engine = new CanvasEngine(
            { canvas: { width: 200, height: 100 } } as CanvasRenderingContext2D,
            new UniInputBridge(),
        );
        const grid = (props: Record<string, unknown>) =>
            compileVueChildren(
                h(Grid, { columns: 1, width: 100, ...props }, () => [
                    h(GridItem, { key: 'first' }, () => h(Text, { text: 'First' })),
                    h(GridItem, { key: 'second' }, () => h(Text, { text: 'Second' })),
                ]),
            );
        for (const [props, height] of [
            [{}, 50],
            [{ cellHeight: 30 }, 30],
            [{ 'cell-height': 40 }, 40],
        ] as const) {
            engine.update(grid(props));
            const scene = engine.scene.children[0];
            expect(scene.props._gridContentHeight).toBe(height * 2);
            expect(scene.children[1].props.y).toBe(height);
        }
        expect(() => grid({ cellHeight: 30, 'cell-height': 40 })).toThrow(
            'Conflicting cellHeight and cell-height values.',
        );
        engine.destroy();
    });

    it('compiles structural VNodes without vue isVNode', () => {
        const vnode = {
            type: GlassTabs,
            props: {
                'default-value': 'week',
                options: [
                    { label: '日', value: 'day' },
                    { label: '周', value: 'week' },
                ],
            },
            key: null,
            children: null,
            __v_isVNode: true,
        };

        expect(compileVueChildren([vnode])[0]).toMatchObject({
            type: 'glassTabs',
            props: { defaultValue: 'week' },
        });
    });

    it('renders stacked messages in the shared Canvas alert host', () => {
        const unregister = registerUniAppMessageHost('canvas');
        vi.useFakeTimers();

        const handle = message.success('Saved', { duration: 2 });
        message.warning('Check', { duration: 0, closable: false });

        expect(uniAppMessages('canvas')).toMatchObject([
            { type: 'success', content: 'Saved', closable: true },
            { type: 'warning', content: 'Check', closable: false },
        ]);
        handle.close();
        expect(uniAppMessages('canvas')).toHaveLength(1);
        message.info('Again', { duration: 0 });
        message.destroy();
        expect(uniAppMessages('canvas')).toEqual([]);
        unregister();
    });

    it('dismisses Canvas messages after the requested duration', () => {
        const unregister = registerUniAppMessageHost('canvas');
        vi.useFakeTimers();
        const onClose = vi.fn();

        message.info('Saved', { duration: 2, onClose });
        expect(uniAppMessages('canvas')).toHaveLength(1);
        vi.advanceTimersByTime(1999);
        expect(onClose).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(onClose).toHaveBeenCalledOnce();
        expect(uniAppMessages('canvas')).toEqual([]);
        unregister();
    });

    it('moves the message host when the first Canvas unmounts', () => {
        const unregisterFirst = registerUniAppMessageHost('first');
        const unregisterSecond = registerUniAppMessageHost('second');
        message.info('Shared', { duration: 0 });

        expect(uniAppMessages('first')).toHaveLength(1);
        expect(uniAppMessages('second')).toEqual([]);
        unregisterFirst();
        expect(uniAppMessages('first')).toEqual([]);
        expect(uniAppMessages('second')).toHaveLength(1);
        unregisterSecond();
    });

    it('removes the oldest messages when the Canvas cannot fit them', () => {
        const unregister = registerUniAppMessageHost('canvas', 2);
        const onClose = vi.fn();
        message.info('One', { duration: 0, onClose });
        message.info('Two', { duration: 0 });
        message.info('Three', { duration: 0 });

        expect(uniAppMessages('canvas')).toMatchObject([{ content: 'Two' }, { content: 'Three' }]);
        expect(onClose).toHaveBeenCalledOnce();
        unregister();
    });

    it('normalizes changed touches before active touches', () => {
        const event: UniTouchEvent = {
            touches: [{ identifier: 1, x: 10, y: 20 }],
            changedTouches: [{ identifier: 2, clientX: 30, clientY: 40 }],
        };

        const point = getTouchPoint(event);

        expect(point?.identifier).toBe(2);
        expect(point && touchCoordinates(point)).toEqual({ x: 30, y: 40 });
    });

    it('uses viewport coordinates before page and relative fallbacks', () => {
        expect(
            touchCoordinates({
                clientX: 12,
                clientY: 24,
                pageX: 112,
                pageY: 124,
                x: 212,
                y: 224,
            }),
        ).toEqual({ x: 12, y: 24 });
    });

    it('tracks input overlay visibility independently from DOM elements', () => {
        const bridge = new UniInputBridge();

        expect(bridge.isOverlayVisible()).toBe(true);
        bridge.setOverlayVisible(false);
        expect(bridge.isOverlayVisible()).toBe(false);
        bridge.destroy();
        expect(bridge.isOverlayVisible()).toBe(false);
    });

    it('keeps dropdown search and popup interaction available without accessibility overlays', () => {
        const bridge = new UniInputBridge();
        const canvas = {
            width: 400,
            height: 400,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }),
            setPointerCapture: () => {},
            releasePointerCapture: () => {},
            hasPointerCapture: () => false,
        };
        const engine = new CanvasEngine({ canvas } as unknown as CanvasRenderingContext2D, bridge);
        const changed = vi.fn();
        const underneath = vi.fn();
        engine.update([
            {
                type: 'dropdown',
                key: null,
                props: { searchable: true, options: ['Alpha', 'Beta'], onChange: changed },
                children: [],
            },
            {
                type: 'button',
                key: null,
                props: { x: 0, y: 72, text: 'Underneath', onClick: underneath },
                children: [],
            },
        ]);
        const click = (x: number, y: number) => {
            const event = {
                currentTarget: canvas,
                clientX: x,
                clientY: y,
                pointerId: 1,
                pointerType: 'mouse',
                preventDefault: () => {},
            } as CanvasPointerEvent;
            engine.pointerDown(event);
            engine.pointerUp(event);
        };
        click(10, 10);
        let snapshot = bridge.accessibilitySnapshot();
        expect(snapshot.controls.map((control) => control.kind)).toEqual(['search']);
        expect(snapshot.dropdownPopups?.[0].layout).toMatchObject({
            width: 200,
            height: 108,
            transform: [1, 0, 0, 1, 0, 36],
        });
        snapshot.controls[0].change?.('Beta');
        engine.setAccessibilityEnabled(true);
        engine.setAccessibilityEnabled(false);
        snapshot = bridge.accessibilitySnapshot();
        expect(snapshot.controls.map((control) => control.kind)).toEqual(['search']);
        expect(snapshot.controls[0].value).toBe('Beta');
        click(10, 90);
        expect(changed).toHaveBeenCalledWith('Beta');
        expect(underneath).not.toHaveBeenCalled();
        expect(bridge.accessibilitySnapshot().dropdownPopups).toEqual([]);
        engine.destroy();
    });

    it.each([true, false])(
        'changes the pagination page size with accessibility=%s',
        (accessibility) => {
            const bridge = new UniInputBridge();
            const canvas = {
                width: 600,
                height: 400,
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 400 }),
                setPointerCapture: () => {},
                releasePointerCapture: () => {},
                hasPointerCapture: () => false,
            };
            const engine = new CanvasEngine(
                { canvas } as unknown as CanvasRenderingContext2D,
                bridge,
            );
            engine.setAccessibilityEnabled(accessibility);
            const onPageSizeChange = vi.fn();
            engine.update([
                {
                    type: 'pagination',
                    key: null,
                    props: { total: 100, onPageSizeChange },
                    children: [],
                },
            ]);
            const dropdown = engine.scene.children[0].children.find(
                (node) => node.type === 'dropdown',
            );
            expect(dropdown).toBeDefined();
            const x = Number(dropdown!.props.x) + 10;
            const click = (y: number) => {
                const event = {
                    currentTarget: canvas,
                    clientX: x,
                    clientY: y,
                    pointerId: 1,
                    pointerType: 'mouse',
                    preventDefault: () => {},
                } as CanvasPointerEvent;
                engine.pointerDown(event);
                engine.pointerUp(event);
            };
            click(10);
            expect(bridge.accessibilitySnapshot().dropdownPopups).toHaveLength(1);
            click(36 + 36 + 10);
            expect(onPageSizeChange).toHaveBeenCalledOnce();
            expect(onPageSizeChange).toHaveBeenCalledWith(20);
            expect(bridge.accessibilitySnapshot().dropdownPopups).toHaveLength(0);
            engine.destroy();
        },
    );

    it('keeps numeric steppers functional when accessibility is disabled', () => {
        const bridge = new UniInputBridge();
        const engine = new CanvasEngine(
            { canvas: { width: 200, height: 100 } } as CanvasRenderingContext2D,
            bridge,
        );
        const changed = vi.fn();
        engine.update([
            {
                type: 'inputNumber',
                key: null,
                props: { defaultValue: 1, min: 0, max: 2, step: 0.5, onChange: changed },
                children: [],
            },
        ]);
        let controls = bridge.accessibilitySnapshot().controls;
        expect(controls.map((control) => control.label)).toEqual([
            'Increase number',
            'Decrease number',
        ]);
        expect(controls.every((control) => control.pressedFeedback)).toBe(true);
        controls[0].activate?.();
        expect(changed).toHaveBeenLastCalledWith(1.5);
        controls = bridge.accessibilitySnapshot().controls;
        controls[0].activate?.();
        expect(changed).toHaveBeenLastCalledWith(2);
        expect(bridge.accessibilitySnapshot().controls[0].disabled).toBe(true);
        engine.setAccessibilityEnabled(true);
        engine.setAccessibilityEnabled(false);
        controls = bridge.accessibilitySnapshot().controls;
        controls[1].activate?.();
        expect(changed).toHaveBeenLastCalledWith(1.5);
        expect(bridge.accessibilitySnapshot().controls[0].disabled).toBe(false);
        engine.destroy();
    });

    it('updates the canvas button press state without activating it', () => {
        const bridge = new UniInputBridge();
        const engine = new CanvasEngine(
            { canvas: { width: 200, height: 100 } } as CanvasRenderingContext2D,
            bridge,
        );
        const onClick = vi.fn();
        engine.setAccessibilityEnabled(true);
        engine.update([
            { type: 'button', key: null, props: { text: 'Save', onClick }, children: [] },
        ]);
        const control = bridge.accessibilitySnapshot().controls[0];
        const button = engine.scene.children[0];
        control.setPressed?.(true);
        expect(button.props.pressed).toBe(true);
        expect(onClick).not.toHaveBeenCalled();
        control.setPressed?.(false);
        expect(button.props.pressed).toBe(false);
        control.activate?.();
        expect(onClick).toHaveBeenCalledOnce();
        button.setProps({ disabled: true });
        control.setPressed?.(true);
        expect(button.props.pressed).toBe(false);
        engine.destroy();
    });

    it('reports unsupported platform input instead of silently succeeding', () => {
        const bridge = new UniInputBridge();

        expect(() => bridge.pickFiles(undefined, false, () => {})).toThrow(
            'File selection is not configured for UniApp',
        );
    });

    it('returns the original files from uni.chooseFile', () => {
        const selectedFiles = [
            { name: 'cover.png', path: '/tmp/cover.png', size: 12, type: 'image' },
            { name: 'clip.mp4', path: '/tmp/clip.mp4', size: 34, type: 'video' },
        ];
        const chooseFile = vi.fn(
            (options: {
                success(result: {
                    tempFiles: Array<{ name: string; path: string; size: number; type: string }>;
                }): void;
            }) => options.success({ tempFiles: selectedFiles }),
        );
        vi.stubGlobal('uni', { chooseFile });
        const selected = vi.fn();

        new UniInputBridge().pickFiles('image/*,.mp4', true, selected);

        const files = selected.mock.calls[0][0];
        expect(files).toBe(selectedFiles);
        expect(files[0]).toBe(selectedFiles[0]);
        expect(files[1]).toBe(selectedFiles[1]);
        expect(chooseFile).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'all', count: 100, extension: undefined }),
        );
    });

    it('prefers the native image chooser for image filters', () => {
        const chooseImage = vi.fn((options: {
            success(result: { tempFiles: Array<{ path: string; size: number }> }): void;
        }) => options.success({ tempFiles: [{ path: '/tmp/photo.jpg', size: 12 }] }));
        const chooseFile = vi.fn();
        vi.stubGlobal('uni', { chooseFile, chooseImage });
        const selected = vi.fn();
        new UniInputBridge().pickFiles('image/*', true, selected);
        expect(chooseImage).toHaveBeenCalledWith(expect.objectContaining({ count: 9 }));
        expect(chooseFile).not.toHaveBeenCalled();
        expect(selected).toHaveBeenCalledWith([
            { path: '/tmp/photo.jpg', name: 'photo.jpg', size: 12, type: 'image/jpeg' },
        ]);
    });

    it('falls back to chooseFile for image filters when chooseImage is unavailable', () => {
        const chooseFile = vi.fn();
        vi.stubGlobal('uni', { chooseFile });
        new UniInputBridge().pickFiles('image/*', false, vi.fn());
        expect(chooseFile).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'image', count: 1 }),
        );
    });

    it('passes extension-only filters to uni.chooseFile', () => {
        const chooseFile = vi.fn();
        vi.stubGlobal('uni', { chooseFile });
        new UniInputBridge().pickFiles('.pdf,.docx', false, vi.fn());
        expect(chooseFile).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'all', count: 1, extension: ['.pdf', '.docx'] }),
        );
    });

    it('preserves browser File objects returned by uni.chooseFile', () => {
        const file = new File(['hello'], 'hello.txt', { type: 'text/plain' });
        vi.stubGlobal('uni', {
            chooseFile: (options: { success(result: { tempFiles: File[] }): void }) =>
                options.success({ tempFiles: [file] }),
        });
        const selected = vi.fn();
        new UniInputBridge().pickFiles(undefined, false, selected);
        expect(selected.mock.calls[0][0][0]).toBe(file);
        expect(file.size).toBe(5);
    });

    it('validates native file categories without replacing their objects', () => {
        const files = [
            { name: 'cover.jpg', path: '/cover.jpg', size: 12, type: 'image' },
            { name: 'track.mp3', path: '/track.mp3', size: 24, type: 'audio' },
        ];
        vi.stubGlobal('uni', {
            chooseFile: (options: { success(result: { tempFiles: typeof files }): void }) =>
                options.success({ tempFiles: files }),
        });
        const canvas = {
            width: 200,
            height: 100,
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 100 }),
            setPointerCapture: () => {},
            releasePointerCapture: () => {},
            hasPointerCapture: () => false,
        };
        const engine = new CanvasEngine(
            { canvas } as unknown as CanvasRenderingContext2D,
            new UniInputBridge(),
        );
        const selected = vi.fn();
        engine.update([
            {
                type: 'upload',
                key: null,
                props: { multiple: true, accept: 'image/jpeg,audio/mpeg', onChange: selected },
                children: [],
            },
        ]);
        const event = {
            currentTarget: canvas,
            clientX: 10,
            clientY: 10,
            pointerId: 1,
            pointerType: 'mouse',
            preventDefault: () => {},
        } as CanvasPointerEvent;
        engine.pointerDown(event);
        engine.pointerUp(event);
        expect(selected).toHaveBeenCalledOnce();
        expect(selected.mock.calls[0][0]).toEqual(files);
        expect(selected.mock.calls[0][0][0]).toBe(files[0]);
        engine.destroy();
    });

    it('binds native video commands to the uni video context', () => {
        const play = vi.fn();
        const pause = vi.fn();
        const seek = vi.fn();
        const requestFullScreen = vi.fn();
        const createVideoContext = vi.fn(() => ({ play, pause, seek, requestFullScreen }));
        vi.stubGlobal('uni', { createVideoContext });
        const component = {};
        const bridge = new UniInputBridge(() => {}, component);
        const resource = bridge.mountVideo(
            'video:test',
            '/tmp/demo.mp4',
            vi.fn(),
            vi.fn(),
            vi.fn(),
        );

        void resource.video.play();
        resource.video.pause();
        resource.video.currentTime = 12;
        resource.enterFullscreen?.();

        expect(play).toHaveBeenCalledOnce();
        expect(pause).toHaveBeenCalledOnce();
        expect(seek).toHaveBeenCalledWith(12);
        expect(requestFullScreen).toHaveBeenCalledWith({ direction: 90 });
        expect(createVideoContext).toHaveBeenCalledWith('video:test', component);
    });

    it('does not seek while synchronizing native video time events', () => {
        const seek = vi.fn();
        vi.stubGlobal('uni', { createVideoContext: () => ({ seek }) });
        const bridge = new UniInputBridge();
        const resource = bridge.mountVideo(
            'video:test',
            '/tmp/demo.mp4',
            vi.fn(),
            vi.fn(),
            vi.fn(),
        );

        bridge.videoEntries()[0].state.update({ currentTime: 3 });
        expect(resource.video.currentTime).toBe(3);
        expect(seek).not.toHaveBeenCalled();
        resource.video.currentTime = 8;
        expect(seek).toHaveBeenCalledOnce();
        expect(seek).toHaveBeenCalledWith(8);
    });

    it('mounts, updates, focuses and forwards native input events', () => {
        const changes: unknown[] = [];
        const bridge = new UniInputBridge(() => changes.push([...bridge.entries()]));
        const layout = {
            width: 120,
            height: 32,
            transform: [1, 0, 0, 1, 10, 20],
            visible: true,
        } as InputLayout;
        const props = { value: 'before', placeholder: 'Name' } as TextControlProps;
        const events: InputEvents = {
            input: (value, cursor) => changes.push({ value, cursor }),
            selection: () => {},
            focus: () => {},
            blur: () => {},
            scroll: () => {},
        };
        const dispose = bridge.mount('input:test', props, layout, events);

        bridge.input('input:test', 'after', 5);
        bridge.focus('input:test');
        bridge.update('input:test', { ...props, value: 'updated' }, layout);

        expect(bridge.entries()[0]).toMatchObject({
            id: 'input:test',
            focus: true,
            focusRequested: true,
            props: { value: 'updated' },
        });
        bridge.didBlur('input:test');
        expect(bridge.entries()[0]).toMatchObject({
            focus: false,
            focusRequested: false,
        });
        expect(changes).toContainEqual({ value: 'after', cursor: 5 });
        dispose();
        expect(bridge.entries()).toEqual([]);
    });

    it('does not turn a native user focus into a programmatic focus request', () => {
        const bridge = new UniInputBridge();
        const layout = {
            width: 120,
            height: 32,
            transform: [1, 0, 0, 1, 10, 20],
            visible: true,
        } as InputLayout;
        bridge.mount('input:test', { value: 'text' } as TextControlProps, layout, {
            input: () => {},
            selection: () => {},
            focus: () => {},
            blur: () => {},
            scroll: () => {},
        });

        bridge.didFocus('input:test');

        expect(bridge.entry('input:test')).toMatchObject({
            focus: true,
            focusRequested: false,
        });
    });

    it('notifies native overlays when an explicit text color is removed', () => {
        const notify = vi.fn();
        const bridge = new UniInputBridge(notify);
        const layout: InputLayout = {
            width: 120,
            height: 32,
            transform: [1, 0, 0, 1, 0, 0],
            visible: true,
        };
        bridge.mount('textarea:test', { value: 'text', color: '#fff' }, layout, {
            input: () => {},
            selection: () => {},
            focus: () => {},
            blur: () => {},
            scroll: () => {},
        });
        bridge.didFocus('textarea:test');
        notify.mockClear();

        bridge.update('textarea:test', { value: 'text' }, layout);

        expect(notify).toHaveBeenCalledOnce();
        expect(bridge.entry('textarea:test')?.props.color).toBeUndefined();
    });

    it('falls back to a valid caret position when the native input reports an invalid cursor', () => {
        const bridge = new UniInputBridge();
        const layout = {
            width: 120,
            height: 32,
            transform: [1, 0, 0, 1, 10, 20],
            visible: true,
        } as InputLayout;
        bridge.mount('input:test', { value: '' } as TextControlProps, layout, {
            input: () => {},
            selection: () => {},
            focus: () => {},
            blur: () => {},
            scroll: () => {},
        });
        const nativeEvents = createUniNativeInputEvents(() => bridge);

        nativeEvents.input('input:test', {
            detail: { value: '1', cursor: 0 },
            target: { selectionStart: 0, selectionEnd: 0 },
        });
        expect(bridge.entry('input:test')?.props.cursorPos).toBe(1);
        expect(bridge.entry('input:test')?.props._selectionEnd).toBe(1);

        nativeEvents.input('input:test', { detail: { value: '1', cursor: -1 } });
        expect(bridge.entry('input:test')?.props.cursorPos).toBe(1);

        nativeEvents.input('input:test', {
            detail: { value: '12', cursor: -1 },
            target: { selectionStart: 1, selectionEnd: 1 },
        });
        expect(bridge.entry('input:test')?.props.cursorPos).toBe(1);

        nativeEvents.input('input:test', { detail: { value: '123', cursor: 9 } });
        expect(bridge.entry('input:test')?.props.cursorPos).toBe(3);
    });

    it('uses a shared Latin font for unconfigured Mini Program text inputs', () => {
        const input: VNode = {
            type: 'input',
            key: null,
            props: { value: '1' },
            children: [],
        };
        const customInput: VNode = {
            ...input,
            type: 'textarea',
            props: { fontFamily: 'A custom font' },
        };
        const text: VNode = { ...input, type: 'text', props: {}, children: [] };

        expect(withMiniProgramInputFontFamily([input, customInput, text])).toEqual([
            { ...input, props: { value: '1', fontFamily: 'Arial, sans-serif' } },
            customInput,
            text,
        ]);
    });

    it.each(['mp-weixin', 'app', 'app-ios'])(
        'renders input text natively on %s but not on the web',
        (platform) => {
            vi.stubGlobal('uni', { getSystemInfoSync: () => ({ uniPlatform: platform }) });
            const mpBridge = new UniInputBridge();
            const mpEngine = new CanvasEngine(
                { canvas: { width: 300, height: 150 } } as CanvasRenderingContext2D,
                mpBridge,
            );
            const controls: VNode[] = [
                { type: 'textarea', key: null, props: { value: 'Hello world' }, children: [] },
                { type: 'input', key: null, props: { value: 'hello' }, children: [] },
                { type: 'glassInput', key: null, props: { value: 'hello' }, children: [] },
                { type: 'inputNumber', key: null, props: { value: 12 }, children: [] },
            ];
            mpEngine.update(controls);
            expect(mpEngine.scene.children.map((node) => node.props._nativeText)).toEqual([
                true, true, true, true,
            ]);
            mpEngine.destroy();

            vi.stubGlobal('uni', { getSystemInfoSync: () => ({ uniPlatform: 'web' }) });
            const webBridge = new UniInputBridge();
            const webEngine = new CanvasEngine(
                { canvas: { width: 300, height: 150 } } as CanvasRenderingContext2D,
                webBridge,
            );
            webEngine.update(controls);
            expect(webEngine.scene.children.map((node) => node.props._nativeText)).toEqual([
                false, false, false, false,
            ]);
            webEngine.destroy();
        },
    );
});
