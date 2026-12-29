import { createRenderer, h, nextTick, ref, type Component, type VNode as VueVNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Canvas, type UniAppCanvasHandle } from '../uniapp/Canvas';
import { Button, Grid, GridItem, Text } from '../uniapp/components';
import { getCanvasImage } from '../image-assets';
import { drawImage } from '../components/Image/image';
import { renderUniAppGuides } from '../uniapp/guides';
import { SceneNode } from '../scene';
import type { AccessibilitySnapshot, VNode, WebInputBridge } from '../types';

const engine = vi.hoisted(() => ({
    update: vi.fn(),
    wheel: vi.fn(),
    pointerDown: vi.fn(),
    pointerMove: vi.fn(),
    pointerUp: vi.fn(),
    pointerLeave: vi.fn(),
    setPixelRatio: vi.fn(),
    requestRender: vi.fn(),
    setAccessibilityEnabled: vi.fn(),
    bridge: null as WebInputBridge | null,
    scene: null as SceneNode | null,
    afterRender: null as (() => void) | null,
    scheduler: null as {
        requestAnimationFrame?: (callback: FrameRequestCallback) => number;
        cancelAnimationFrame?: (handle: number) => void;
    } | null,
}));
vi.mock('../engine', () => ({
    CanvasEngine: class {
        scene = new SceneNode('root');
        constructor(
            _context: unknown,
            bridge: WebInputBridge,
            _onFrame: unknown,
            _pixelRatio: number,
            _onEvent: unknown,
            _accessibility: boolean,
            scheduler: typeof engine.scheduler,
        ) {
            engine.bridge = bridge;
            engine.scene = this.scene;
            engine.scheduler = scheduler;
        }
        update = engine.update;
        wheel = engine.wheel;
        pointerDown = engine.pointerDown;
        pointerMove = engine.pointerMove;
        pointerUp = engine.pointerUp;
        pointerLeave = engine.pointerLeave;
        setPixelRatio = engine.setPixelRatio;
        requestRender = engine.requestRender;
        setAccessibilityEnabled = engine.setAccessibilityEnabled;
        setStaticCacheEnabled() {}
        start(afterRender?: () => void) {
            engine.afterRender = afterRender ?? null;
        }
        destroy() {}
    },
}));

vi.mock('../uniapp/NativeDatePicker.uvue', async () => {
    const { defineComponent, h } = await import('vue');
    return {
        default: defineComponent({
            props: ['value', 'start', 'end', 'disabled', 'height'],
            emits: ['open', 'change', 'cancel'],
            setup:
                (props, { attrs, emit }) =>
                () =>
                    h('picker', {
                        ...attrs,
                        ...props,
                        onOpen: () => emit('open'),
                        onChange: (event: unknown) => emit('change', event),
                        onCancel: () => emit('cancel'),
                    }),
        }),
    };
});

vi.mock('../uniapp/NativeTextControl.uvue', async () => {
    const { defineComponent, h } = await import('vue');
    return {
        default: defineComponent({
            props: [
                'entry',
                'multiline',
                'disabled',
                'accessibility',
                'overlayStyle',
                'placeholderStyle',
                'cursorColor',
            ],
            emits: [
                'input',
                'focus',
                'blur',
                'compositionstart',
                'compositionend',
                'select',
                'keyup',
                'click',
                'scroll',
            ],
            setup:
                (props, { attrs, emit }) =>
                () =>
                    h(props.multiline ? 'textarea' : 'input', {
                        ...attrs,
                        value: props.entry.props.value ?? props.entry.props.defaultValue ?? '',
                        disabled: props.disabled,
                        'placeholder-style': props.placeholderStyle,
                        'cursor-color': props.cursorColor,
                        'aria-label': props.accessibility
                            ? props.entry.props.ariaLabel ||
                              props.entry.props.placeholder ||
                              (props.multiline ? 'Canvas textarea' : 'Canvas input')
                            : undefined,
                        class: props.multiline ? 'canvas-ui-native-textarea' : undefined,
                        'data-canvas-input-id': props.multiline ? props.entry.id : undefined,
                        style: props.overlayStyle,
                        onInput: (event: unknown) => emit('input', event),
                        onFocus: (event: unknown) => emit('focus', event),
                        onBlur: () => emit('blur'),
                        onCompositionstart: () => emit('compositionstart'),
                        onCompositionend: (event: unknown) => emit('compositionend', event),
                        onSelect: (event: unknown) => emit('select', event),
                        onKeyup: (event: unknown) => emit('keyup', event),
                        onClick: (event: unknown) => emit('click', event),
                        onScroll: (event: unknown) => emit('scroll', event),
                    }),
        }),
    };
});

vi.mock('../uniapp/NativeVideo.uvue', async () => {
    const { defineComponent, h } = await import('vue');
    return {
        default: defineComponent({
            props: [
                'id',
                'src',
                'controls',
                'autoplay',
                'muted',
                'loop',
                'objectFit',
                'overlayStyle',
            ],
            emits: ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata', 'progress', 'error'],
            setup:
                (props, { attrs, emit }) =>
                () =>
                    h('video', {
                        ...attrs,
                        id: props.id,
                        src: props.src,
                        controls: props.controls,
                        autoplay: props.autoplay,
                        muted: props.muted,
                        loop: props.loop,
                        style: props.overlayStyle,
                        'object-fit': props.objectFit,
                        onPlay: () => emit('play'),
                        onPause: () => emit('pause'),
                        onEnded: () => emit('ended'),
                        onTimeupdate: (event: unknown) => emit('timeupdate', event),
                        onLoadedmetadata: (event: unknown) => emit('loadedmetadata', event),
                        onProgress: () => emit('progress'),
                        onError: (event: unknown) => emit('error', event),
                    }),
        }),
    };
});

interface HostNode {
    type: string;
    parent: HostNode | null;
    children: HostNode[];
    props: Record<string, unknown>;
    getContext(): { canvas: { width: number; height: number }; scale(): void };
}

function node(type = ''): HostNode {
    return {
        type,
        parent: null,
        children: [],
        props: {},
        getContext: () => ({ canvas: { width: 0, height: 0 }, scale: () => {} }),
    };
}

const renderer = createRenderer<HostNode, HostNode>({
    createElement: (type) => node(type),
    createText: () => node('text'),
    createComment: () => node('comment'),
    setText: () => {},
    setElementText: () => {},
    patchProp: (element, key, _old, value) => {
        element.props[key] = value;
    },
    insert: (child, parent) => {
        child.parent = parent;
        parent.children.push(child);
    },
    remove: (child) => {
        if (child.parent)
            child.parent.children = child.parent.children.filter((item) => item !== child);
    },
    parentNode: (element) => element.parent,
    nextSibling: () => null,
});

afterEach(() => {
    engine.update.mockReset();
    engine.wheel.mockReset();
    engine.pointerDown.mockReset();
    engine.pointerMove.mockReset();
    engine.pointerUp.mockReset();
    engine.pointerLeave.mockReset();
    engine.setPixelRatio.mockReset();
    engine.requestRender.mockReset();
    engine.setAccessibilityEnabled.mockReset();
    engine.bridge = null;
    engine.scene = null;
    engine.afterRender = null;
    engine.scheduler = null;
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe('uni-app Canvas', () => {
    it('keeps functional native controls without accessibility semantics when disabled', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const accessibility = ref(false);
        const root = node();
        const app = renderer.createApp({
            render: () =>
                h(Canvas, { width: 200, height: 100, accessibility: accessibility.value }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();
        const onInput = vi.fn();
        const step = vi.fn();
        const search = vi.fn();
        const events = {
            input: onInput,
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
        };
        const layout = {
            width: 100,
            height: 30,
            transform: [1, 0, 0, 1, 0, 0] as [number, number, number, number, number, number],
            visible: true,
        };
        engine.bridge!.mount('input:test', { value: '', ariaLabel: 'Name' }, layout, events);
        engine.bridge!.mount('datePicker:test', { value: '', ariaLabel: 'Date' }, layout, events);
        engine.bridge!.syncAccessibility!({
            controls: [
                {
                    id: 'step',
                    kind: 'button',
                    label: 'Increase',
                    disabled: false,
                    layout,
                    pressedFeedback: true,
                    activate: step,
                },
                {
                    id: 'search',
                    kind: 'search',
                    label: 'Search',
                    disabled: false,
                    layout,
                    change: search,
                },
            ],
            order: ['step', 'search'],
        });
        await nextTick();
        const children = () => root.children[0].children;
        const nativeInput = () =>
            children().find((child) => child.type === 'input' && child.props.value === '');
        const searchInput = () =>
            children().find(
                (child) => child.type === 'input' && child.props.placeholder === 'Search',
            );
        const picker = () => children().find((child) => child.type === 'picker');
        const functionalButton = () =>
            children().find((child) => child.type === (accessibility.value ? 'button' : 'view'));
        expect(
            children().find((child) => child.type === 'canvas')?.props['aria-label'],
        ).toBeUndefined();
        expect(nativeInput()?.props['aria-label']).toBeUndefined();
        expect(picker()?.props['aria-label']).toBeUndefined();
        expect(searchInput()?.props['aria-label']).toBeUndefined();
        expect(functionalButton()?.props.role).toBeUndefined();
        expect(functionalButton()?.props['aria-label']).toBeUndefined();
        (functionalButton()!.props.onClick as () => void)();
        (searchInput()!.props.onInput as (event: unknown) => void)({ detail: { value: 'abc' } });
        expect(step).toHaveBeenCalledOnce();
        expect(search).toHaveBeenCalledWith('abc');
        accessibility.value = true;
        await nextTick();
        await nextTick();
        expect(engine.setAccessibilityEnabled).toHaveBeenLastCalledWith(true);
        expect(nativeInput()?.props['aria-label']).toBe('Name');
        expect(picker()?.props['aria-label']).toBe('Date');
        expect(searchInput()?.props['aria-label']).toBe('Search');
        expect(functionalButton()?.props['aria-label']).toBe('Increase');
        accessibility.value = false;
        await nextTick();
        await nextTick();
        expect(engine.setAccessibilityEnabled).toHaveBeenLastCalledWith(false);
        expect(nativeInput()?.props['aria-label']).toBeUndefined();
        expect(functionalButton()?.props['aria-label']).toBeUndefined();
        (functionalButton()!.props.onClick as () => void)();
        expect(step).toHaveBeenCalledTimes(2);
        app.unmount();
    });

    it('uses native text and themed placeholder colors on app platforms', async () => {
        vi.stubGlobal('uni', {
            getDeviceInfo: () => ({ devicePixelRatio: 1 }),
            getSystemInfoSync: () => ({ uniPlatform: 'app' }),
        });
        const root = node();
        const app = renderer.createApp({
            render: () =>
                h(Canvas, { width: 200, height: 100, class: 'dark', accessibility: true }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();
        const events = {
            input: vi.fn(),
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
        };
        engine.bridge!.mount(
            'textarea:test',
            { value: 'Hello', ariaLabel: 'Notes' },
            { width: 160, height: 60, transform: [1, 0, 0, 1, 0, 0], visible: true },
            events,
        );
        await nextTick();
        const textarea = root.children[0].children.find(
            (child) => child.props['aria-label'] === 'Notes',
        );
        expect(textarea?.props.style).toMatchObject({ color: '#e6e6e6' });
        expect(textarea?.props['placeholder-style']).toBe('color: #8c8c8c');
        expect(textarea?.props['cursor-color']).toBe('#e6e6e6');
        app.unmount();
    });

    it('synchronizes the native input selection and horizontal scroll on web', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        vi.stubGlobal('document', {});
        class NativeInput {
            value = 'long text';
            selectionStart = 4;
            selectionEnd = 4;
            scrollLeft = 24;
            scrollTop = 0;
            scrollHeight = 19;
            clientHeight = 19;
            clientWidth = 100;
        }
        vi.stubGlobal('HTMLInputElement', NativeInput);
        vi.stubGlobal('HTMLTextAreaElement', class {});
        const root = node();
        const app = renderer.createApp({
            render: () => h(Canvas, { width: 200, height: 100, accessibility: true }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();
        const events = {
            input: vi.fn(),
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
            horizontalScroll: vi.fn(),
        };
        engine.bridge!.mount(
            'input:test',
            { value: 'long text', ariaLabel: 'Name' },
            {
                width: 160,
                height: 35,
                transform: [1, 0, 0, 1, 0, 0],
                visible: true,
            },
            events,
        );
        await nextTick();
        const input = root.children[0].children.find(
            (child) => child.props['aria-label'] === 'Name',
        );
        if (!input) throw new Error('Native input was not rendered');
        expect(input.props.style).toMatchObject({ display: 'flex', alignItems: 'center' });
        (input.props.onKeyup as (event: unknown) => void)({
            target: { querySelector: () => new NativeInput() },
        });
        await nextTick();
        expect(events.selection).toHaveBeenLastCalledWith(4, 4);
        expect(events.horizontalScroll).toHaveBeenLastCalledWith(24);
        app.unmount();
    });

    it('toggles the development grid independently without blocking pointer events', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const showGridGuides = ref(false);
        const root = node();
        const app = renderer.createApp({
            render: () =>
                h(Canvas, { width: 250, height: 150, showGridGuides: showGridGuides.value }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();
        expect(root.children[0].children).toHaveLength(1);
        showGridGuides.value = true;
        await nextTick();
        const guide = root.children[0].children[1];
        expect(guide.props.style).toMatchObject({ pointerEvents: 'none' });
        expect(guide.children.length).toBeGreaterThan(0);
        showGridGuides.value = false;
        await nextTick();
        expect(root.children[0].children).toHaveLength(1);
        app.unmount();
    });

    it('renders clipped transformed component bounds separately from the grid', () => {
        const overlay = renderUniAppGuides(200, 100, false, [
            {
                id: 1,
                kind: 'rect',
                x: 0,
                y: 0,
                width: 60,
                height: 20,
                transform: [1, 0.5, 0.25, 2, 15, 20],
                clipBounds: [15, 20, 40, 40],
            },
        ]);
        expect(overlay?.props?.style).toMatchObject({ pointerEvents: 'none' });
        expect(overlay?.children).toHaveLength(1);
        const clip = (overlay?.children as VueVNode[])[0];
        expect(clip.props?.style).toMatchObject({
            left: '15px',
            top: '20px',
            width: '25px',
            height: '20px',
            overflow: 'hidden',
        });
        const content = (clip.children as VueVNode[])[0];
        const box = (content.children as VueVNode[])[0];
        const transform = String(box.props?.style.transform);
        const parts = transform.match(
            /^translate\(([^p]+)px, ([^p]+)px\) rotate\(([^d]+)deg\) scaleX\(([^)]+)\) scaleY\(([^)]+)\) rotate\(([^d]+)deg\)$/,
        );
        expect(parts).not.toBeNull();
        if (!parts) throw new Error('Invalid guide transform.');
        const [, x, y, angle, scaleX, scaleY, angle2] = parts.map(Number);
        expect(x).toBeCloseTo(15);
        expect(y).toBeCloseTo(20);
        const first = (angle * Math.PI) / 180;
        const second = (angle2 * Math.PI) / 180;
        expect(
            Math.cos(first) * scaleX * Math.cos(second) -
                Math.sin(first) * scaleY * Math.sin(second),
        ).toBeCloseTo(1);
        expect(
            Math.sin(first) * scaleX * Math.cos(second) +
                Math.cos(first) * scaleY * Math.sin(second),
        ).toBeCloseTo(0.5);
        expect(
            -Math.cos(first) * scaleX * Math.sin(second) -
                Math.sin(first) * scaleY * Math.cos(second),
        ).toBeCloseTo(0.25);
        expect(
            -Math.sin(first) * scaleX * Math.sin(second) +
                Math.cos(first) * scaleY * Math.cos(second),
        ).toBeCloseTo(2);
        expect(renderUniAppGuides(200, 100, false, [])).toBeNull();
    });

    it('updates component bounds after a render and hides them independently', async () => {
        vi.stubEnv('NODE_ENV', 'development');
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const showComponentBounds = ref(false);
        const root = node();
        const app = renderer.createApp({
            render: () =>
                h(Canvas, {
                    width: 200,
                    height: 100,
                    showComponentBounds: showComponentBounds.value,
                }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();
        const scene = engine.scene;
        expect(scene).not.toBeNull();
        const rect = new SceneNode('rect', { x: 10, y: 20, width: 60, height: 20 });
        rect.parent = scene;
        scene?.children.push(rect);
        showComponentBounds.value = true;
        await nextTick();
        expect(engine.requestRender).toHaveBeenCalled();
        engine.afterRender?.();
        await nextTick();
        expect(root.children[0].children[1].props.style).toMatchObject({ pointerEvents: 'none' });
        showComponentBounds.value = false;
        await nextTick();
        expect(root.children[0].children).toHaveLength(1);
        app.unmount();
    });

    it('does not render either guide in production', async () => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const root = node();
        const app = renderer.createApp({
            render: () =>
                h(Canvas, {
                    width: 200,
                    height: 100,
                    showGridGuides: true,
                    showComponentBounds: true,
                }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();
        engine.afterRender?.();
        await nextTick();
        expect(root.children[0].children).toHaveLength(1);
        app.unmount();
    });

    it('exports from the initialized CanvasContext and releases it on unmount', async () => {
        const blob = new Blob(['canvas']);
        const context = {
            canvas: { width: 0, height: 0 },
            scale: () => {},
        };
        const getContext = vi.fn(() => context);
        vi.stubGlobal('uni', {
            getWindowInfo: () => ({ pixelRatio: 1 }),
            createCanvasContextAsync: ({ success }: { success: (context: unknown) => void }) =>
                success({
                    getContext,
                    toDataURL: () => 'data:image/png;base64,canvas',
                    toBlob: (callback: (value: Blob) => void) => callback(blob),
                }),
        });
        const root = node();
        const canvasRef = ref<UniAppCanvasHandle | null>(null);
        const app = renderer.createApp({
            render: () => h(Canvas, { ref: canvasRef, width: 200, height: 100 }),
        });
        app.mount(root);
        Reflect.deleteProperty(root.children[0].children[0], 'getContext');
        const handle = canvasRef.value;
        if (!handle) throw new Error('Canvas ref is unavailable');
        expect(handle.getCanvas()).toBeNull();
        expect(() => handle.toDataURL()).toThrow('not initialized');
        await nextTick();
        await nextTick();
        expect(getContext).toHaveBeenCalledOnce();
        expect(getContext).toHaveBeenCalledWith('2d');
        expect(handle.getCanvas()).toBe(context.canvas);
        expect(getContext).toHaveBeenCalledOnce();
        expect(handle.toDataURL()).toBe('data:image/png;base64,canvas');
        await expect(handle.toBlob()).resolves.toBe(blob);
        app.unmount();
        expect(handle.getCanvas()).toBeNull();
        expect(() => handle.toDataURL()).toThrow('not initialized');
    });

    it('exports from the direct canvas when the async API is unavailable', async () => {
        vi.stubGlobal('uni', { getWindowInfo: () => ({ pixelRatio: 1 }) });
        const root = node();
        const canvasRef = ref<UniAppCanvasHandle | null>(null);
        const app = renderer.createApp({
            render: () => h(Canvas, { ref: canvasRef, width: 200, height: 100 }),
        });
        app.mount(root);
        Object.assign(root.children[0].children[0], {
            toDataURL: () => 'data:image/png;base64,direct',
        });
        await nextTick();
        expect(canvasRef.value?.toDataURL()).toBe('data:image/png;base64,direct');
        app.unmount();
    });

    it('uses the asynchronously acquired CanvasContext to create images', async () => {
        const image = {
            src: '',
            width: 20,
            height: 20,
            onload: null,
            onerror: null,
        } as HTMLImageElement;
        const context = Object.assign({} as CanvasRenderingContext2D, {
            canvas: { width: 0, height: 0 },
            scale: () => {},
            save: () => {},
            restore: () => {},
            beginPath: () => {},
            rect: () => {},
            clip: () => {},
            drawImage: vi.fn(),
        });
        const createImage = vi.fn(() => image);
        const createCanvasContextAsync = vi.fn(
            (options: {
                success: (value: {
                    getContext: () => CanvasRenderingContext2D;
                    createImage: typeof createImage;
                }) => void;
            }) => options.success({ getContext: () => context, createImage }),
        );
        vi.stubGlobal('uni', {
            getWindowInfo: () => ({ pixelRatio: 1 }),
            createCanvasContextAsync,
        });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        Reflect.deleteProperty(root.children[0].children[0], 'getContext');
        await nextTick();
        await nextTick();

        expect(createCanvasContextAsync).toHaveBeenCalledOnce();
        expect(getCanvasImage('uni-canvas.png', context)).toBeNull();
        expect(createImage).toHaveBeenCalledOnce();
        image.onload?.call(image, new Event('load'));
        expect(getCanvasImage('uni-canvas.png', context)).toBe(image);
        drawImage(context, { src: 'uni-canvas.png', width: 20, height: 20 });
        expect(context.drawImage).toHaveBeenCalledWith(image, 0, 0, 20, 20);
        app.unmount();
    });

    it('directs mini programs to the WCanvas entry instead of rendering the legacy Canvas', async () => {
        vi.stubGlobal('uni', {
            getSystemInfoSync: () => ({ uniPlatform: 'mp-weixin' }),
            getDeviceInfo: () => ({ devicePixelRatio: 1 }),
        });
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        const root = node();
        const onReady = vi.fn();
        const app = renderer.createApp({
            render: () => h(Canvas, { width: 200, height: 100, onReady }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();

        expect(root.children[0].children).toHaveLength(0);
        expect(onReady).not.toHaveBeenCalled();
        expect(log).toHaveBeenCalledWith(
            '[canvas-ui/uniapp] Canvas is not supported on mini programs. Use WCanvas.uvue instead.',
        );
        app.unmount();
        log.mockRestore();
    });

    it('falls back to the direct canvas when asynchronous acquisition fails', async () => {
        const error = new Error('unavailable');
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.stubGlobal('uni', {
            getWindowInfo: () => ({ pixelRatio: 1 }),
            createCanvasContextAsync: ({ fail }: { fail: (error: Error) => void }) => {
                canvas.getContext = getContext;
                fail(error);
            },
        });
        const root = node();
        const onReady = vi.fn();
        const app = renderer.createApp({
            render: () => h(Canvas, { width: 200, height: 100, onReady }),
        });
        app.mount(root);
        const canvas = root.children[0].children[0];
        const getContext = canvas.getContext;
        Reflect.deleteProperty(canvas, 'getContext');
        await nextTick();
        await nextTick();
        expect(log).toHaveBeenCalledWith('[canvas-ui/uniapp] Failed to initialize Canvas.', error);
        expect(onReady).toHaveBeenCalledOnce();
        app.unmount();
        log.mockRestore();
    });

    it('prefers the cross-platform CanvasContext scheduler over the direct canvas', async () => {
        const requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
            callback(42);
            return 7;
        });
        const cancelAnimationFrame = vi.fn();
        const createCanvasContextAsync = vi.fn(
            ({ success }: { success: (context: unknown) => void }) =>
                success({
                    getContext: () => ({ canvas: { width: 0, height: 0 }, scale() {} }),
                    requestAnimationFrame,
                    cancelAnimationFrame,
                }),
        );
        vi.stubGlobal('uni', {
            getWindowInfo: () => ({ pixelRatio: 1 }),
            createCanvasContextAsync,
        });
        const root = node();
        const onReady = vi.fn();
        const app = renderer.createApp({
            render: () => h(Canvas, { width: 200, height: 100, onReady }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();

        expect(onReady).toHaveBeenCalledOnce();
        expect(createCanvasContextAsync).toHaveBeenCalledOnce();
        const callback = vi.fn();
        expect(engine.scheduler?.requestAnimationFrame?.(callback)).toBe(7);
        expect(callback).toHaveBeenCalledWith(42);
        engine.scheduler?.cancelAnimationFrame?.(7);
        expect(cancelAnimationFrame).toHaveBeenCalledWith(7);
        app.unmount();
    });

    it('does not duplicate pending initialization or initialize after unmount', async () => {
        let success: ((value: unknown) => void) | undefined;
        const createCanvasContextAsync = vi.fn((options: { success: (value: unknown) => void }) => {
            success = options.success;
        });
        vi.stubGlobal('uni', {
            getWindowInfo: () => ({ pixelRatio: 1 }),
            createCanvasContextAsync,
        });
        const root = node();
        const onReady = vi.fn();
        const app = renderer.createApp({
            render: () => h(Canvas, { width: 200, height: 100, onReady }),
        });
        app.mount(root);
        (root.children[0].children[0].props.onReady as () => void)();
        await nextTick();
        expect(createCanvasContextAsync).toHaveBeenCalledOnce();
        app.unmount();
        if (!success) throw new Error('CanvasContext request was not made');
        success({ getContext: () => ({ canvas: {}, scale() {} }) });
        expect(onReady).not.toHaveBeenCalled();
    });

    it('initializes and resizes without getDeviceInfo', async () => {
        vi.stubGlobal('uni', { getWindowInfo: () => ({ pixelRatio: 2 }) });
        const root = node();
        const width = ref(200);
        const onReady = vi.fn();
        const app = renderer.createApp({
            render: () => h(Canvas, { width: width.value, height: 100, onReady }),
        });
        app.mount(root);
        const canvas = { width: 0, height: 0 };
        const scale = vi.fn();
        root.children[0].children[0].getContext = () => ({ canvas, scale });
        await nextTick();
        await nextTick();
        expect(onReady).toHaveBeenCalledOnce();
        expect(canvas).toEqual({ width: 400, height: 200 });
        expect(scale).toHaveBeenCalledWith(2, 2);

        width.value = 250;
        await nextTick();
        expect(canvas).toEqual({ width: 500, height: 200 });
        expect(engine.setPixelRatio).toHaveBeenCalledWith(2);
        app.unmount();
    });

    it('lets pointer input reach canvas dropdowns beneath accessibility controls', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        engine.bridge?.syncAccessibility?.({
            controls: [
                {
                    id: 'page-size',
                    kind: 'select',
                    label: 'Items per page',
                    disabled: false,
                    layout: {
                        width: 120,
                        height: 36,
                        transform: [1, 0, 0, 1, 0, 0],
                        visible: true,
                    },
                },
            ],
            order: ['page-size'],
        });
        await nextTick();
        expect(root.children[0].children[1].props.style).toMatchObject({ pointerEvents: 'none' });
        app.unmount();
    });

    it('lets canvas gestures pass through GlassTabs accessibility controls', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        const activate = vi.fn();
        engine.bridge?.syncAccessibility?.({
            controls: [
                {
                    id: 'tab',
                    kind: 'radio',
                    label: 'Week',
                    disabled: false,
                    pointerInteractive: false,
                    layout: { width: 80, height: 40, transform: [1, 0, 0, 1, 0, 0], visible: true },
                    activate,
                },
            ],
            order: ['tab'],
        });
        await nextTick();
        const tab = root.children[0].children[1];
        expect(tab.props.style).toMatchObject({ pointerEvents: 'none' });
        (tab.props.onClick as () => void)();
        expect(activate).toHaveBeenCalledOnce();
        app.unmount();
    });

    it('forwards button press feedback without invoking the click twice', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        const activate = vi.fn();
        const setPressed = vi.fn();
        engine.bridge?.syncAccessibility?.({
            controls: [
                {
                    id: 'button',
                    kind: 'button',
                    label: 'Save',
                    disabled: false,
                    layout: {
                        width: 100,
                        height: 36,
                        transform: [1, 0, 0, 1, 0, 0],
                        visible: true,
                    },
                    setPressed,
                    activate,
                },
            ],
            order: ['button'],
        });
        await nextTick();
        const button = root.children[0].children[1];
        (button.props.onPointerdown as () => void)();
        (button.props.onTouchstart as () => void)();
        expect(setPressed).toHaveBeenCalledTimes(1);
        expect(setPressed).toHaveBeenLastCalledWith(true);
        expect(activate).not.toHaveBeenCalled();
        (button.props.onTouchcancel as () => void)();
        expect(setPressed).toHaveBeenLastCalledWith(false);
        (button.props.onPointerdown as () => void)();
        (button.props.onPointerup as () => void)();
        (button.props.onClick as () => void)();
        expect(setPressed.mock.calls.map(([pressed]) => pressed)).toEqual([
            true,
            false,
            true,
            false,
        ]);
        expect(activate).toHaveBeenCalledOnce();
        app.unmount();
    });

    it('forwards accessibility button hover to the canvas engine', async () => {
        vi.stubGlobal('uni', {
            getDeviceInfo: () => ({ devicePixelRatio: 1 }),
            getElementById: () => ({
                getBoundingClientRect: () => ({ left: 30, top: 40, width: 200, height: 100 }),
            }),
        });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        engine.bridge?.syncAccessibility?.({
            controls: [
                {
                    id: 'menu-item',
                    kind: 'button',
                    label: 'Menu item',
                    disabled: false,
                    layout: {
                        width: 100,
                        height: 36,
                        transform: [1, 0, 0, 1, 0, 0],
                        visible: true,
                    },
                },
            ],
            order: ['menu-item'],
        });
        await nextTick();
        const button = root.children[0].children[1];
        (button.props.onPointermove as (event: unknown) => void)({
            pointerType: 'mouse',
            pointerId: 1,
            clientX: 45,
            clientY: 50,
            currentTarget: {
                getBoundingClientRect: () => ({ left: 100, top: 100, width: 100, height: 36 }),
            },
            preventDefault: () => {},
        });
        expect(engine.pointerMove).toHaveBeenCalledOnce();
        expect(engine.pointerMove.mock.lastCall?.[0]).toMatchObject({
            clientX: 45,
            clientY: 50,
            pointerType: 'mouse',
        });
        expect(engine.pointerMove.mock.lastCall?.[0].currentTarget.getBoundingClientRect()).toEqual(
            {
                left: 30,
                top: 40,
                width: 200,
                height: 100,
            },
        );
        (button.props.onPointerleave as (event: unknown) => void)({ pointerType: 'mouse' });
        expect(engine.pointerLeave).toHaveBeenCalledWith('mouse');
        app.unmount();
    });

    it('shows and clears numeric stepper press feedback for pointer and touch', async () => {
        let mode = 'light';
        let onThemeChange: (() => void) | undefined;
        vi.stubGlobal('uni', {
            getDeviceInfo: () => ({ devicePixelRatio: 1 }),
            getAppBaseInfo: () => ({ appTheme: mode }),
            onAppThemeChange: (listener: () => void) => {
                onThemeChange = listener;
            },
        });
        const root = node();
        const theme = ref('theme-green');
        const app = renderer.createApp({
            render: () => h(Canvas, { width: 200, height: 100, class: theme.value }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();
        const activate = vi.fn();
        engine.bridge?.syncAccessibility?.({
            controls: [
                {
                    id: 'increase',
                    kind: 'button',
                    label: 'Increase number',
                    disabled: false,
                    pressedFeedback: true,
                    layout: {
                        width: 24,
                        height: 18,
                        transform: [1, 0, 0, 1, 100, 0],
                        visible: true,
                    },
                    activate,
                },
                {
                    id: 'disabled',
                    kind: 'button',
                    label: 'Disabled',
                    disabled: true,
                    pressedFeedback: true,
                    layout: {
                        width: 24,
                        height: 18,
                        transform: [1, 0, 0, 1, 100, 18],
                        visible: true,
                    },
                },
                {
                    id: 'ordinary',
                    kind: 'button',
                    label: 'Ordinary',
                    disabled: false,
                    layout: {
                        width: 24,
                        height: 18,
                        transform: [1, 0, 0, 1, 100, 36],
                        visible: true,
                    },
                },
            ],
            order: ['increase', 'disabled', 'ordinary'],
        });
        await nextTick();
        const button = root.children[0].children[1];
        const disabled = root.children[0].children[2];
        const ordinary = root.children[0].children[3];
        expect(disabled.props.onPointerdown).toBeUndefined();
        expect(disabled.props.onTouchstart).toBeUndefined();
        expect(ordinary.props.onPointerdown).toBeUndefined();
        expect(ordinary.props.style).toMatchObject({ opacity: '0.001', background: 'transparent' });
        expect(button.props.style).toMatchObject({ opacity: '0.001', background: 'transparent' });
        (button.props.onPointerdown as () => void)();
        await nextTick();
        expect(button.props.style).toMatchObject({
            opacity: '0.18',
            background: '#389e0d',
        });
        theme.value = 'theme-purple';
        await nextTick();
        await nextTick();
        expect(button.props.style).toMatchObject({ background: '#722ed1' });
        theme.value = '';
        await nextTick();
        mode = 'dark';
        onThemeChange?.();
        await nextTick();
        expect(button.props.style).toMatchObject({ background: '#3c85ec' });
        (button.props.onPointercancel as () => void)();
        await nextTick();
        expect(button.props.style).toMatchObject({ opacity: '0.001', background: 'transparent' });
        (button.props.onTouchstart as () => void)();
        await nextTick();
        expect(button.props.style).toMatchObject({ opacity: '0.18' });
        (button.props.onTouchend as () => void)();
        (button.props.onClick as () => void)();
        await nextTick();
        expect(button.props.style).toMatchObject({ opacity: '0.001' });
        expect(activate).toHaveBeenCalledOnce();
        (button.props.onKeydown as (event: unknown) => void)({ key: ' ' });
        await nextTick();
        expect(button.props.style).toMatchObject({ opacity: '0.18' });
        (button.props.onBlur as () => void)();
        await nextTick();
        expect(button.props.style).toMatchObject({ opacity: '0.001' });
        app.unmount();
    });

    it('renders dropdown search above a popup pointer layer using canvas coordinates', async () => {
        vi.stubGlobal('uni', {
            getDeviceInfo: () => ({ devicePixelRatio: 1 }),
            getElementById: () => ({
                getBoundingClientRect: () => ({ left: 30, top: 40, width: 200, height: 100 }),
            }),
        });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        const change = vi.fn();
        const keyDown = vi.fn();
        const layout = {
            width: 100,
            height: 30,
            transform: [1, 0, 0, 1, 10, 40] as [number, number, number, number, number, number],
            visible: true,
        };
        engine.bridge?.syncAccessibility?.({
            controls: [
                {
                    id: 'search',
                    kind: 'search',
                    label: 'Search',
                    disabled: false,
                    value: 'A',
                    layout,
                    change,
                    keyDown,
                },
            ],
            order: ['search'],
            dropdownPopups: [{ id: 'dropdown', layout: { ...layout, height: 90 } }],
        });
        await nextTick();
        const overlay = root.children[0].children[1];
        const search = root.children[0].children[2];
        expect(search.props).toMatchObject({
            value: 'A',
            placeholder: 'Search',
            style: { backgroundColor: '#fff', color: '#333', zIndex: 1 },
        });
        expect(overlay.props.style).toMatchObject({ height: '90px', zIndex: 1 });
        (search.props.onInput as (event: unknown) => void)({ detail: { value: 'Beta' } });
        expect(change).toHaveBeenCalledWith('Beta');
        (search.props.onKeydown as (event: unknown) => void)({
            key: 'ArrowDown',
            preventDefault: () => {},
            stopPropagation: () => {},
        });
        expect(keyDown).toHaveBeenCalledWith('ArrowDown');
        (overlay.props.onPointerdown as (event: unknown) => void)({
            currentTarget: {
                getBoundingClientRect: () => ({ left: 100, top: 100, width: 100, height: 90 }),
                setPointerCapture: () => {},
            },
            clientX: 45,
            clientY: 50,
            pointerType: 'mouse',
            pointerId: 1,
            button: 0,
            preventDefault: () => {},
        });
        expect(engine.pointerDown.mock.lastCall?.[0].currentTarget.getBoundingClientRect()).toEqual(
            {
                left: 30,
                top: 40,
                width: 200,
                height: 100,
            },
        );
        app.unmount();
    });

    it('measures the canvas instead of the popup when routing native touch events', async () => {
        let reportBounds:
            | ((bounds: { left: number; top: number; width: number; height: number }) => void)
            | undefined;
        const query = {
            in: () => query,
            select: () => ({
                boundingClientRect: (callback: typeof reportBounds) => {
                    reportBounds = callback;
                    return query;
                },
            }),
            exec: () => reportBounds?.({ left: 30, top: 40, width: 200, height: 100 }),
        };
        vi.stubGlobal('uni', {
            getDeviceInfo: () => ({ devicePixelRatio: 1 }),
            createSelectorQuery: () => query,
        });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        engine.bridge?.syncAccessibility?.({
            controls: [],
            order: [],
            dropdownPopups: [
                {
                    id: 'dropdown',
                    layout: {
                        width: 100,
                        height: 90,
                        transform: [1, 0, 0, 1, 10, 40],
                        visible: true,
                    },
                },
            ],
        });
        await nextTick();
        const overlay = root.children[0].children[1];
        (overlay.props.onTouchstart as (event: unknown) => void)({
            touches: [{ clientX: 45, clientY: 50 }],
            currentTarget: {
                getBoundingClientRect: () => ({ left: 100, top: 100, width: 100, height: 90 }),
            },
        });
        expect(engine.pointerDown.mock.lastCall?.[0].currentTarget.getBoundingClientRect()).toEqual(
            {
                left: 30,
                top: 40,
                width: 200,
                height: 100,
            },
        );
        app.unmount();
    });

    it('uses the date picker overlay and forwards its value, bounds and lifecycle', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        const events = {
            input: vi.fn(),
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
        };
        const layout = {
            width: 120,
            height: 36,
            transform: [1, 0, 0, 1, 10, 20] as [number, number, number, number, number, number],
            visible: true,
        };
        engine.bridge!.mount(
            'datePicker:test',
            {
                value: '2026-03-01',
                minDate: '2026-01-01',
                maxDate: '2026-12-31',
            },
            layout,
            events,
        );
        await nextTick();
        const picker = root.children[0].children[1];
        expect(picker.props).toMatchObject({
            value: '2026-03-01',
            start: '2026-01-01',
            end: '2026-12-31',
            disabled: false,
            height: 36,
            style: {
                display: 'block',
                transform: 'matrix(1,0,0,1,10,20)',
                zIndex: 100,
            },
        });
        (picker.props.onOpen as () => void)();
        (picker.props.onChange as (event: unknown) => void)({ detail: { value: '2026/4/12' } });
        expect(events.focus).toHaveBeenCalledOnce();
        expect(events.input).toHaveBeenCalledWith('2026-04-12', 10);
        expect(events.blur).toHaveBeenCalledOnce();

        (picker.props.onOpen as () => void)();
        (picker.props.onCancel as () => void)();
        expect(events.input).toHaveBeenCalledTimes(2);
        expect(events.input).toHaveBeenLastCalledWith('', 0);
        expect(events.blur).toHaveBeenCalledTimes(2);

        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        (picker.props.onOpen as () => void)();
        (picker.props.onChange as (event: unknown) => void)({ detail: {} });
        expect(error).toHaveBeenCalledOnce();
        expect(events.input).toHaveBeenCalledTimes(2);
        expect(events.blur).toHaveBeenCalledTimes(3);
        error.mockRestore();

        engine.bridge!.update(
            'datePicker:test',
            { value: '2026-04-12', disabled: true },
            {
                ...layout,
                visible: false,
            },
        );
        await nextTick();
        expect(picker.props).toMatchObject({
            value: '2026-04-12',
            disabled: true,
            style: { display: 'none' },
        });
        (picker.props.onOpen as () => void)();
        (picker.props.onChange as (event: unknown) => void)({ detail: { value: '2026-04-13' } });
        expect(events.focus).toHaveBeenCalledTimes(3);
        expect(events.input).toHaveBeenCalledTimes(2);
        app.unmount();
    });

    it('forwards native video events and reports playback changes', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        const onPausedChange = vi.fn();
        const video = new SceneNode('video', {
            _workerVideoId: 'video:test',
            width: 120,
            height: 80,
            onPausedChange,
        });
        video.parent = engine.scene;
        engine.scene!.children.push(video);
        const onLoad = vi.fn();
        const onTime = vi.fn();
        engine.bridge!.mountVideo!('video:test', 'test.mp4', onLoad, onTime, vi.fn());
        for (const muted of [false, true]) {
            const id = `video:${muted}`;
            const explicitVideo = new SceneNode('video', { _workerVideoId: id, muted });
            explicitVideo.parent = engine.scene;
            engine.scene!.children.push(explicitVideo);
            engine.bridge!.mountVideo!(id, 'test.mp4', vi.fn(), vi.fn(), vi.fn());
        }
        await nextTick();
        const overlay = root.children[0].children.find((child) => child.props.id === 'video:test');
        if (!overlay) throw new Error('Native video was not rendered');
        expect(overlay.props.muted).toBe(true);
        expect(
            root.children[0].children.find((child) => child.props.id === 'video:false')?.props
                .muted,
        ).toBe(false);
        expect(
            root.children[0].children.find((child) => child.props.id === 'video:true')?.props.muted,
        ).toBe(true);
        (overlay.props.onPlay as () => void)();
        (overlay.props.onTimeupdate as (event: unknown) => void)({
            detail: { currentTime: 3, duration: 10 },
        });
        (overlay.props.onPause as () => void)();
        expect(onLoad).toHaveBeenCalledWith(null);
        expect(onTime).toHaveBeenCalledWith(3, 10);
        expect(onPausedChange.mock.calls).toEqual([[false], [true]]);
        app.unmount();
    });

    it('reuses an unchanged virtual grid when another component changes', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const volume = ref(1);
        const grid = h(Grid as Component, { virtual: true, height: 100 }, () =>
            h(GridItem, {}, () => h(Text, { text: 'grid item' })),
        );
        const app = renderer.createApp({
            setup: () => () =>
                h(Canvas, { width: 200, height: 100 }, () => [
                    grid,
                    h(Text, { text: String(volume.value) }),
                ]),
        });
        app.mount(node());
        await nextTick();
        await nextTick();
        const first = (engine.update.mock.lastCall?.[0] as VNode[])[0];
        volume.value = 2;
        await nextTick();
        const latest = engine.update.mock.lastCall?.[0] as VNode[];
        expect(latest[0]).toBe(first);
        expect(latest[1].props.text).toBe('2');
        app.unmount();
    });

    it('updates a stable virtual grid when a reactive child changes', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const label = ref('first');
        const grid = h(Grid as Component, { virtual: true, height: 100 }, () =>
            h(GridItem, {}, () => h(Text, { text: label.value })),
        );
        const app = renderer.createApp({
            setup: () => () => h(Canvas, { width: 200, height: 100 }, () => [grid]),
        });
        app.mount(node());
        await nextTick();
        await nextTick();
        const first = (engine.update.mock.lastCall?.[0] as VNode[])[0];
        label.value = 'second';
        await nextTick();
        const second = (engine.update.mock.lastCall?.[0] as VNode[])[0];
        expect(second.props._gridCacheToken).not.toBe(first.props._gridCacheToken);
        expect(second.children[0].children[0].props.text).toBe('second');
        app.unmount();
    });

    it('does not repeatedly update a recreated virtual grid after an overlay update', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const label = ref('first');
        engine.update.mockImplementation(() => {
            if (engine.update.mock.calls.length < 5)
                engine.bridge?.syncAccessibility?.({ controls: [], order: [] });
        });
        const app = renderer.createApp({
            render: () =>
                h(Canvas, { width: 200, height: 100 }, () =>
                    h(Grid as Component, { virtual: true, height: 100 }, () =>
                        h(GridItem, {}, () => h(Text, { text: label.value })),
                    ),
                ),
        });
        app.mount(node());
        await nextTick();
        await nextTick();

        expect(engine.update).toHaveBeenCalledOnce();
        label.value = 'second';
        await nextTick();
        await nextTick();
        expect(engine.update).toHaveBeenCalledTimes(2);
        const tree = engine.update.mock.lastCall?.[0] as VNode[];
        expect(tree[0].children[0].children[0].props.text).toBe('second');
        app.unmount();
    });

    it('reuses a recreated virtual grid when an unrelated node changes', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const counter = ref(0);
        const app = renderer.createApp({
            render: () =>
                h(Canvas, { width: 200, height: 100 }, () => [
                    h(Grid as Component, { virtual: true, height: 100 }, () =>
                        h(GridItem, {}, () => h(Text, { text: 'item' })),
                    ),
                    h(Text, { text: String(counter.value) }),
                ]),
        });
        app.mount(node());
        await nextTick();
        await nextTick();
        const first = (engine.update.mock.lastCall?.[0] as VNode[])[0];
        counter.value++;
        await nextTick();
        expect((engine.update.mock.lastCall?.[0] as VNode[])[0]).toBe(first);
        app.unmount();
    });

    it('uses the latest callback even when all other props are unchanged', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const value = ref('old');
        const calls: string[] = [];
        const app = renderer.createApp({
            setup: () => () => {
                const current = value.value;
                return h(Canvas, { width: 200, height: 100 }, () =>
                    h(Button, { text: 'button', onClick: () => calls.push(current) }),
                );
            },
        });
        app.mount(node());
        await nextTick();
        await nextTick();
        const tree = engine.update.mock.calls[0][0] as VNode[];
        const click = tree[0].props.onClick as () => void;
        value.value = 'new';
        await nextTick();
        click();
        expect(calls).toEqual(['new']);
        app.unmount();
    });

    it('updates callbacks and scene changes even when an overlay update is pending', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const value = ref('old');
        const calls: string[] = [];
        const app = renderer.createApp({
            setup: () => () => {
                const current = value.value;
                return h(Canvas, { width: 200, height: 100 }, () => [
                    h(Button, { text: 'button', onClick: () => calls.push(current) }),
                    h(Text, { text: current }),
                ]);
            },
        });
        app.mount(node());
        await nextTick();
        await nextTick();
        const initial = engine.update.mock.calls[0][0] as VNode[];
        const click = initial[0].props.onClick as () => void;
        engine.bridge?.syncAccessibility?.({ controls: [], order: [] } as AccessibilitySnapshot);
        value.value = 'new';
        await nextTick();
        click();
        const latest = engine.update.mock.lastCall?.[0] as VNode[];
        expect(calls).toEqual(['new']);
        expect(latest[1].props.text).toBe('new');
        app.unmount();
    });

    it('uses the current canvas bounds for a wheel event without a preceding pointer event', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        const canvas = root.children[0].children[0];
        const onWheel = canvas.props.onWheel as (event: unknown) => void;
        onWheel({
            currentTarget: {
                getBoundingClientRect: () => ({ left: 30, top: 40, width: 200, height: 100 }),
            },
            clientX: 50,
            clientY: 60,
            deltaY: 10,
            preventDefault: () => {},
        });
        expect(engine.wheel.mock.lastCall?.[0].currentTarget.getBoundingClientRect()).toEqual({
            left: 30,
            top: 40,
            width: 200,
            height: 100,
        });
        app.unmount();
    });

    it('lets slider pointer events reach the canvas and supports keyboard changes', async () => {
        vi.stubGlobal('uni', { getDeviceInfo: () => ({ devicePixelRatio: 1 }) });
        const root = node();
        const app = renderer.createApp({
            render: () => h(Canvas, { width: 200, height: 100, accessibility: true }),
        });
        app.mount(root);
        await nextTick();
        await nextTick();
        const change = vi.fn();
        engine.bridge?.syncAccessibility?.({
            controls: [
                {
                    id: 'slider',
                    kind: 'slider',
                    label: 'Volume',
                    layout: {
                        width: 100,
                        height: 32,
                        transform: [1, 0, 0, 1, 0, 0],
                        visible: true,
                    },
                    disabled: false,
                    min: 0,
                    max: 10,
                    step: 2,
                    value: 4,
                    change,
                },
            ],
            order: ['slider'],
        });
        await nextTick();
        const slider = root.children[0].children[1];
        expect(slider.props.role).toBe('slider');
        expect(slider.props['aria-valuenow']).toBe(4);
        expect(slider.props.style).toMatchObject({ pointerEvents: 'none' });
        const preventDefault = vi.fn();
        const keydown = slider.props.onKeydown as (event: unknown) => void;
        keydown({ key: 'ArrowRight', preventDefault });
        expect(change).toHaveBeenLastCalledWith('6');
        keydown({ key: 'Home', preventDefault });
        expect(change).toHaveBeenLastCalledWith('0');
        expect(preventDefault).toHaveBeenCalledTimes(2);
        app.unmount();
    });

    it('queues touch events until asynchronous canvas bounds are available', async () => {
        let reportBounds:
            | ((bounds: { left: number; top: number; width: number; height: number }) => void)
            | undefined;
        const query = {
            in: () => query,
            select: () => ({
                boundingClientRect: (callback: typeof reportBounds) => {
                    reportBounds = callback;
                    return query;
                },
            }),
            exec: () => {},
        };
        vi.stubGlobal('uni', {
            getDeviceInfo: () => ({ devicePixelRatio: 1 }),
            createSelectorQuery: () => query,
        });
        const root = node();
        const app = renderer.createApp({ render: () => h(Canvas, { width: 200, height: 100 }) });
        app.mount(root);
        await nextTick();
        await nextTick();
        const canvas = root.children[0].children[0];
        const event = { changedTouches: [{ identifier: 1, clientX: 60, clientY: 70 }] };
        (canvas.props.onTouchstart as (event: unknown) => void)(event);
        (canvas.props.onTouchend as (event: unknown) => void)(event);
        expect(engine.pointerDown).not.toHaveBeenCalled();
        reportBounds?.({ left: 30, top: 40, width: 200, height: 100 });
        expect(engine.pointerDown).toHaveBeenCalledOnce();
        expect(engine.pointerUp).toHaveBeenCalledOnce();
        expect(engine.pointerDown.mock.lastCall?.[0].touchDragEnabled).toBe(false);
        expect(engine.pointerDown.mock.lastCall?.[0].currentTarget.getBoundingClientRect()).toEqual(
            {
                left: 30,
                top: 40,
                width: 200,
                height: 100,
            },
        );
        app.unmount();
    });
});
