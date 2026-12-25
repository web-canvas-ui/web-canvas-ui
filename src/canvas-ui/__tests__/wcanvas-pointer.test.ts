import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compileScript, parse } from '@vue/compiler-sfc';
import ts from 'typescript';
import * as Vue from 'vue';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { overlayTextStyle } from '../input-bridge';
import { inputClearBounds } from '../components/Input/size';
import { isInputKind } from '../components/shared';
import { createUniFrameScheduler, createWCanvasId, UniInputBridge } from '../uniapp/runtime';
import * as canvasExport from '../uniapp/canvas-export';
import type { UniAppCanvasHandle } from '../uniapp/Canvas';
import type WCanvas from '../uniapp/WCanvas.uvue';
import * as inputEvents from '../uniapp/input-events';
import * as carouselBindings from '../uniapp/carousel-bindings';
import * as videoEvents from '../uniapp/video-events';
import * as touchScroll from '../uniapp/touch-scroll';
import * as webTouchModule from '../web/touch';
import * as scrollRegions from '../uniapp/scroll-regions';
import { createCarouselController } from '../components/Carousel/controller';
import type { InputEvents, InputLayout, TextControlProps } from '../types';

class HostNode {
    parent: HostNode | null = null;
    children: HostNode[] = [];
    props: Record<string, unknown> = {};
    constructor(readonly type: string) {}
    getBoundingClientRect() {
        return { left: 100, top: 200, width: 320, height: 180 };
    }
    setPointerCapture = vi.fn();
}

const renderer = Vue.createRenderer<HostNode, HostNode>({
    createElement: (type) => new HostNode(type),
    createText: () => new HostNode('text'),
    createComment: () => new HostNode('comment'),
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
            child.parent.children = child.parent.children.filter((node) => node !== child);
    },
    parentNode: (element) => element.parent,
    nextSibling: () => null,
});

const NativeTextControlStub = Vue.defineComponent({
    props: [
        'entry',
        'multiline',
        'disabled',
        'accessibility',
        'overlayStyle',
        'placeholderStyle',
        'cursorColor',
    ],
    setup:
        (props, { attrs }) =>
        () =>
            Vue.h(props.multiline ? 'textarea' : 'input', {
                ...attrs,
                value: props.entry.props.value ?? props.entry.props.defaultValue ?? '',
                disabled: props.disabled,
                'placeholder-style': props.placeholderStyle,
                'cursor-color': props.cursorColor,
                'aria-label': props.accessibility
                    ? props.entry.props.ariaLabel ||
                      props.entry.props.placeholder ||
                      (props.multiline ? 'Canvas textarea' : 'Canvas input')
                    : null,
                style: props.overlayStyle,
            }),
});

const NativeVideoStub = Vue.defineComponent({
    props: ['id', 'src', 'controls', 'autoplay', 'muted', 'loop', 'objectFit', 'overlayStyle'],
    setup:
        (props, { attrs }) =>
        () =>
            Vue.h('video', {
                ...attrs,
                id: props.id,
                src: props.src,
                controls: props.controls,
                autoplay: props.autoplay,
                muted: props.muted,
                loop: props.loop,
                'object-fit': props.objectFit,
                style: props.overlayStyle,
            }),
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('WCanvas browser pointer events', () => {
    it('updates native text labels with the accessibility setting', async () => {
        const filename = resolve('src/canvas-ui/uniapp/NativeTextControl.uvue');
        const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), { filename });
        expect(errors).toEqual([]);
        const script = compileScript(descriptor, { id: 'native-text-a11y', inlineTemplate: true });
        const js = ts.transpileModule(script.content, {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
        }).outputText;
        const componentModule = { exports: {} as { default: Vue.Component } };
        new Function('require', 'module', 'exports', js)(
            (name: string) => {
                if (name !== 'vue') throw new Error(`Unexpected dependency: ${name}`);
                return Vue;
            },
            componentModule,
            componentModule.exports,
        );
        const accessibility = Vue.ref(false);
        const onInput = vi.fn();
        const root = new HostNode('root');
        const app = renderer.createApp({
            render: () =>
                Vue.h('view', [
                    Vue.h(componentModule.exports.default, {
                        entry: { id: 'input:test', props: { ariaLabel: 'Name' } },
                        multiline: false,
                        disabled: false,
                        accessibility: accessibility.value,
                        onInput,
                    }),
                    Vue.h(componentModule.exports.default, {
                        entry: { id: 'textarea:test', props: { ariaLabel: 'Notes' } },
                        multiline: true,
                        disabled: false,
                        accessibility: accessibility.value,
                    }),
                ]),
        });
        app.mount(root);
        const input = root.children[0].children.find((child) => child.type === 'input')!;
        const textarea = root.children[0].children.find((child) => child.type === 'textarea')!;
        expect(input.props['aria-label']).toBeNull();
        expect(textarea.props['aria-label']).toBeNull();
        (input.props.onInput as (event: unknown) => void)({ detail: { value: 'test' } });
        expect(onInput).toHaveBeenCalledOnce();
        accessibility.value = true;
        await Vue.nextTick();
        expect(input.props['aria-label']).toBe('Name');
        expect(textarea.props['aria-label']).toBe('Notes');
        accessibility.value = false;
        await Vue.nextTick();
        expect(input.props['aria-label']).toBeNull();
        expect(textarea.props['aria-label']).toBeNull();
        app.unmount();
    });

    it('keeps the native canvas size style static while sizing its host dynamically', () => {
        const source = readFileSync(resolve('src/canvas-ui/uniapp/WCanvas.uvue'), 'utf8');
        const nativeCanvas = source.split('<!-- #ifndef WEB -->')[1]?.split('<!-- #endif -->')[0];
        expect(nativeCanvas).toContain('style="display: block; width: 100%; height: 100%;"');
        expect(nativeCanvas).not.toContain(':style=');
        expect(source).toContain('width: `${width}px`, height: `${height}px`');
        expect(source).toContain('@touchmove.stop="onTouchMove"');
    });

    it('positions a native input over the canvas and forwards its input and focus', async () => {
        const events: InputEvents = {
            input: vi.fn(),
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
            horizontalScroll: vi.fn(),
            nativeCaret: vi.fn(),
        };
        const textareaInput = vi.fn();
        const dateInput = vi.fn();
        const numberInput = vi.fn();
        const numberStep = vi.fn();
        const clearInput = vi.fn();
        const clearGlassInput = vi.fn();
        const carouselCommand = vi.fn();
        const carouselController = createCarouselController();
        const videoLoad = vi.fn();
        const videoTime = vi.fn();
        const videoPausedChange = vi.fn();
        const setAccessibilityEnabled = vi.fn();
        let frame: ((time: number, context: object) => void) | undefined;
        let videoX = 20;
        const inputProps: TextControlProps = {
            value: '',
            placeholder: '输入内容',
            clearable: true,
        };
        const layout: InputLayout = {
            width: 200,
            height: 35,
            transform: [1, 0, 0, 1, 16, 40],
            visible: true,
        };
        let bridge: UniInputBridge | undefined;
        const videoNode = {
            type: 'video',
            props: {
                _workerVideoId: 'video:example',
                width: 120,
                height: 80,
                controls: true,
                visible: true,
                muted: undefined as boolean | undefined,
                onPausedChange: videoPausedChange,
            },
        };
        const numberNode = { type: 'inputNumber', props: {} };
        const inputNode = { type: 'input', props: {} };
        const glassInputNode = { type: 'glassInput', props: {} };
        const carouselNode = { type: 'carousel', props: {}, setProps: vi.fn() };
        class FakeEngine {
            scene = {
                traverse: (
                    visit: (
                        node: typeof videoNode | typeof numberNode | typeof carouselNode,
                    ) => void,
                ) => {
                    visit(videoNode);
                    visit(numberNode);
                    visit(inputNode);
                    visit(glassInputNode);
                    visit(carouselNode);
                },
            };
            controlCarousel = carouselCommand;
            constructor(_context: unknown, inputBridge: UniInputBridge, onFrame: typeof frame) {
                bridge = inputBridge;
                frame = onFrame;
            }
            update() {
                bridge?.mount('input:example', inputProps, layout, events);
                bridge?.mount(
                    'textarea:example',
                    { value: '', rows: 3 },
                    { ...layout, height: 75 },
                    {
                        ...events,
                        input: textareaInput,
                    },
                );
                bridge?.mount(
                    'inputNumber:example',
                    { value: '2' },
                    { ...layout, width: 176 },
                    {
                        ...events,
                        input: numberInput,
                    },
                );
                bridge?.mount('datePicker:example', { value: '', minDate: '2020-01-01' }, layout, {
                    ...events,
                    input: dateInput,
                });
                bridge?.mountVideo('video:example', 'test.mp4', videoLoad, videoTime, vi.fn());
                bridge?.syncAccessibility({
                    controls: [
                        {
                            id: 'number:Increase',
                            kind: 'button',
                            label: 'Increase number',
                            layout: {
                                ...layout,
                                width: 24,
                                height: 18,
                                transform: [1, 0, 0, 1, 192, 40],
                            },
                            disabled: false,
                            pressedFeedback: true,
                            activate: numberStep,
                        },
                        {
                            id: 'number:Decrease',
                            kind: 'button',
                            label: 'Decrease number',
                            layout: {
                                ...layout,
                                width: 24,
                                height: 18,
                                transform: [1, 0, 0, 1, 192, 58],
                            },
                            disabled: true,
                            pressedFeedback: true,
                            activate: numberStep,
                        },
                        {
                            id: 'input:clear',
                            kind: 'button',
                            label: 'Clear input',
                            layout: { ...layout, width: 24, transform: [1, 0, 0, 1, 192, 40] },
                            disabled: false,
                            activate: clearInput,
                        },
                        {
                            id: 'glassInput:clear',
                            kind: 'button',
                            label: 'Clear glass input',
                            layout: { ...layout, width: 24, transform: [1, 0, 0, 1, 192, 80] },
                            disabled: false,
                            activate: clearGlassInput,
                        },
                    ],
                    order: [],
                });
            }
            setStaticCacheEnabled() {}
            setAccessibilityEnabled = setAccessibilityEnabled;
            requestRender() {}
            render() {}
            start() {}
            destroy() {}
        }
        const filename = resolve('src/canvas-ui/uniapp/WCanvas.uvue');
        const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), { filename });
        expect(errors).toEqual([]);
        const script = compileScript(descriptor, {
            id: 'wcanvas-input-test',
            inlineTemplate: true,
        });
        const js = ts.transpileModule(script.content, {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
        }).outputText;
        let miniProgram = false;
        let appPlatform = false;
        const modules: Record<string, unknown> = {
            vue: Vue,
            '../engine': { CanvasEngine: FakeEngine },
            '../engine/accessibility': {
                accessibilityId: (node: { type: string }) =>
                    node.type === 'inputNumber' ? 'number' : node.type,
            },
            '../engine/nodes': {
                activeDialog: () => null,
                textControlLayout: (node: typeof videoNode, value: InputLayout) => ({
                    ...value,
                    visible: node.props.visible,
                }),
            },
            '../engine/transform': { nodeTransform: () => [1, 0, 0, 1, videoX, 70] },
            '../image-assets': { registerCanvasImageProvider: vi.fn() },
            '../input-bridge': { overlayTextStyle },
            '../components/Input/size': { inputClearBounds },
            '../components/InputNumber/inputNumber': { NUMBER_BUTTON_WIDTH: 24 },
            '../components/shared': { isInputKind },
            '../components/Input/textarea-layout': { measureTextareaLayout: () => null },
            '../components/draw-utils': { setCanvasThemeColors: vi.fn() },
            './image-assets': {},
            './canvas-export': canvasExport,
            './input-events': inputEvents,
            './carousel-bindings': carouselBindings,
            './video-events': videoEvents,
            './touch-scroll': touchScroll,
            '../web/touch': webTouchModule,
            './scroll-regions': { uniScrollRegions: () => [] },
            './theme': {
                resolveUniThemePalette: () => ({
                    '--canvas-ui-input-color': '#123456',
                    '--canvas-ui-input-placeholder-color': '#abcdef',
                }),
                subscribeUniThemeChange: () => () => {},
            },
            './NativeDatePicker.uvue': Vue.defineComponent({
                props: ['value', 'start', 'end', 'disabled'],
                emits: ['open', 'change', 'cancel'],
                setup:
                    (props, { attrs, emit }) =>
                    () =>
                        Vue.h('picker-control', {
                            ...attrs,
                            ...props,
                            onOpen: () => emit('open'),
                            onChange: (event: unknown) => emit('change', event),
                            onCancel: () => emit('cancel'),
                        }),
            }),
            './NativeTextControl.uvue': NativeTextControlStub,
            './NativeVideo.uvue': NativeVideoStub,
            './input-font': { withMiniProgramInputFontFamily: (nodes: unknown[]) => nodes },
            './runtime': {
                createUniFrameScheduler,
                createWCanvasId,
                getTouchPoint: (event: { touches?: unknown[] }) => event.touches?.[0],
                touchCoordinates: (point: { clientX: number; clientY: number }) => ({
                    x: point.clientX,
                    y: point.clientY,
                }),
                getUniPixelRatio: () => 1,
                isUniMiniProgram: () => miniProgram,
                isUniNativeTextPlatform: () => miniProgram || appPlatform,
                registerUniGlassSurface: () => undefined,
                UniInputBridge,
            },
        };
        const componentModule = { exports: {} as { default?: Vue.Component } };
        new Function('require', 'module', 'exports', js)(
            (name: string) => {
                if (!(name in modules)) throw new Error(`Unexpected dependency: ${name}`);
                return modules[name];
            },
            componentModule,
            componentModule.exports,
        );
        if (!componentModule.exports.default) throw new Error('WCanvas component was not compiled');
        vi.stubGlobal('uni', {
            createCanvasContextAsync: ({ success }: { success: (context: unknown) => void }) =>
                success({ getContext: () => ({ canvas: {}, scale() {} }) }),
            createVideoContext: () => null,
        });
        const root = new HostNode('root');
        const accessibility = Vue.ref(true);
        const component = componentModule.exports.default;
        const app = renderer.createApp({
            render: () =>
                Vue.h(component, {
                    width: 320,
                    height: 180,
                    accessibility: accessibility.value,
                    nodes: [
                        {
                            type: 'carousel',
                            key: null,
                            props: { controller: carouselController },
                            children: [],
                        },
                    ],
                }),
        });
        const updates = vi.fn();
        app.mixin({ updated: updates });
        app.mount(root);
        await Vue.nextTick();
        await Vue.nextTick();
        carouselController.next();
        expect(carouselCommand).toHaveBeenCalledWith(expect.any(String), 'next');
        const input = root.children[0].children.find((node) => node.type === 'input');
        if (!input || !bridge) throw new Error('Native input was not mounted');
        expect(input.props.style).toMatchObject({
            width: '200px',
            height: '35px',
            transform: 'matrix(1,0,0,1,16,40)',
            color: 'transparent',
            display: 'block',
        });
        expect(events.nativeCaret).toHaveBeenCalledWith(true);
        (input.props.onFocus as () => void)();
        (input.props.onInput as (event: unknown) => void)({ detail: { value: '你好', cursor: 2 } });
        await Vue.nextTick();
        expect(events.focus).toHaveBeenCalledOnce();
        expect(events.input).toHaveBeenCalledWith('你好', 2);
        expect(input.props.value).toBe('你好');
        expect(input.props.style).toMatchObject({ width: '172px' });
        (input.props.onCompositionstart as () => void)();
        (input.props.onInput as (event: unknown) => void)({ detail: { value: '中', cursor: 1 } });
        expect(events.input).toHaveBeenCalledTimes(1);
        (input.props.onCompositionend as (event: unknown) => void)({
            detail: { value: '中文', cursor: 2 },
        });
        expect(events.input).toHaveBeenLastCalledWith('中文', 2);
        class FakeNativeInput {
            value = '你好';
            selectionStart = 1;
            selectionEnd = 1;
            scrollLeft = 32;
            scrollTop = 0;
            scrollHeight = 19;
            clientHeight = 19;
            clientWidth = 100;
        }
        vi.stubGlobal('HTMLInputElement', FakeNativeInput);
        vi.stubGlobal('document', {});
        class FakeNativeTextarea {
            value = '多行';
            selectionStart = 2;
            selectionEnd = 2;
            scrollLeft = 0;
            scrollTop = 30;
            scrollHeight = 120;
            clientHeight = 59;
            clientWidth = 169;
            closest() {
                return { getAttribute: () => 'textarea:example' };
            }
        }
        vi.stubGlobal('HTMLTextAreaElement', FakeNativeTextarea);
        const nativeInput = new FakeNativeInput();
        (input.props.onKeyup as (event: unknown) => void)({
            target: { querySelector: () => nativeInput },
        });
        await Vue.nextTick();
        expect(events.selection).toHaveBeenLastCalledWith(1, 1);
        expect(events.horizontalScroll).toHaveBeenLastCalledWith(32);
        const inputs = root.children[0].children.filter((node) => node.type === 'input');
        expect(inputs).toHaveLength(2);
        expect(inputs[1].props.style).toMatchObject({ width: '176px' });
        (inputs[1].props.onInput as (event: unknown) => void)({
            detail: { value: '3.5', cursor: 3 },
        });
        expect(numberInput).toHaveBeenCalledWith('3.5', 3);
        const numberButtons = root.children[0].children.filter(
            (node) =>
                node.props['aria-label'] === 'Increase number' ||
                node.props['aria-label'] === 'Decrease number',
        );
        expect(numberButtons).toHaveLength(2);
        expect(numberButtons[0].props.style).toMatchObject({
            width: '24px',
            height: '18px',
            transform: 'matrix(1,0,0,1,192,40)',
        });
        (numberButtons[0].props.onPointerdown as () => void)();
        await Vue.nextTick();
        expect(numberButtons[0].props.style).toMatchObject({
            background: 'rgba(22, 119, 255, 0.18)',
        });
        (numberButtons[0].props.onPointerleave as () => void)();
        await Vue.nextTick();
        expect(numberButtons[0].props.style).toMatchObject({ background: 'transparent' });
        (numberButtons[0].props.onTouchstart as () => void)();
        await Vue.nextTick();
        expect(numberButtons[0].props.style).toMatchObject({
            background: 'rgba(22, 119, 255, 0.18)',
        });
        (numberButtons[0].props.onTouchcancel as () => void)();
        (numberButtons[1].props.onPointerdown as () => void)();
        await Vue.nextTick();
        expect(numberButtons[0].props.style).toMatchObject({ background: 'transparent' });
        expect(numberButtons[1].props.style).toMatchObject({ background: 'transparent' });
        (numberButtons[0].props.onPointerdown as () => void)();
        (numberButtons[0].props.onPointerup as () => void)();
        (numberButtons[0].props.onTouchstart as () => void)();
        (numberButtons[0].props.onTouchend as () => void)();
        await Vue.nextTick();
        expect(numberButtons[0].props.style).toMatchObject({ background: 'transparent' });
        (numberButtons[0].props.onClick as () => void)();
        (numberButtons[1].props.onClick as () => void)();
        expect(numberStep).toHaveBeenCalledOnce();
        const clearButtons = root.children[0].children.filter(
            (node) =>
                node.props['aria-label'] === 'Clear input' ||
                node.props['aria-label'] === 'Clear glass input',
        );
        expect(clearButtons).toHaveLength(2);
        (clearButtons[0].props.onClick as () => void)();
        (clearButtons[1].props.onClick as () => void)();
        expect(clearInput).toHaveBeenCalledOnce();
        expect(clearGlassInput).toHaveBeenCalledOnce();
        const textarea = root.children[0].children.find((node) => node.type === 'textarea');
        if (!textarea) throw new Error('Native textarea was not mounted');
        expect(textarea.props.style).toMatchObject({ height: '75px' });
        (textarea.props.onInput as (event: unknown) => void)({
            detail: { value: '多行', cursor: 2 },
        });
        expect(textareaInput).toHaveBeenCalledWith('多行', 2);
        (textarea.props.onScroll as (event: unknown) => void)({
            target: { querySelector: () => new FakeNativeTextarea() },
        });
        await Vue.nextTick();
        expect(events.scroll).toHaveBeenLastCalledWith(30, 136, 75, 185);
        expect(textarea.props.style).toMatchObject({
            paddingLeft: '0',
            paddingRight: '0',
            paddingTop: '0',
            paddingBottom: '0',
            '--canvas-ui-textarea-padding': '8px',
        });
        class FakeWebHost {
            listener?: (event: Event) => void;
            addEventListener(_type: string, listener: (event: Event) => void) {
                this.listener = listener;
            }
            removeEventListener() {
                this.listener = undefined;
            }
            emit(target: unknown) {
                const event = new Event('scroll');
                Object.defineProperty(event, 'target', { value: target });
                this.listener?.(event);
            }
        }
        vi.stubGlobal('HTMLElement', FakeWebHost);
        const host = new FakeWebHost();
        const stopScroll = inputEvents
            .createUniNativeInputEvents(() => bridge ?? null)
            .observeWebScroll(host);
        const scrollCalls = vi.mocked(events.scroll).mock.calls.length;
        host.emit({ scrollTop: 999 });
        expect(events.scroll).toHaveBeenCalledTimes(scrollCalls);
        host.emit(new FakeNativeTextarea());
        await Vue.nextTick();
        expect(events.scroll).toHaveBeenLastCalledWith(30, 136, 75, 185);
        vi.stubGlobal('getComputedStyle', () => ({
            paddingLeft: '0px',
            paddingRight: '0px',
            paddingTop: '0px',
            paddingBottom: '0px',
        }));
        host.emit(new FakeNativeTextarea());
        await Vue.nextTick();
        expect(events.scroll).toHaveBeenLastCalledWith(30, 120, 59, 169);
        stopScroll();
        expect(host.listener).toBeUndefined();
        const picker = root.children[0].children.find((node) => node.type === 'picker-control');
        if (!picker) throw new Error('Native date picker was not mounted');
        (picker.props.onOpen as () => void)();
        (picker.props.onChange as (event: unknown) => void)({ detail: { value: '2026/1/2' } });
        expect(dateInput).toHaveBeenCalledWith('2026-01-02', 10);
        (picker.props.onOpen as () => void)();
        (picker.props.onCancel as () => void)();
        expect(dateInput).toHaveBeenLastCalledWith('', 0);
        await Vue.nextTick();
        const video = root.children[0].children.find((node) => node.type === 'video');
        if (!video) throw new Error('Native video was not mounted');
        expect(video.props.muted).toBe(true);
        accessibility.value = false;
        await Vue.nextTick();
        expect(setAccessibilityEnabled).toHaveBeenLastCalledWith(false);
        expect(input.props['aria-label']).toBeNull();
        expect(textarea.props['aria-label']).toBeNull();
        expect(picker.props['aria-label']).toBeNull();
        expect(numberButtons[0].props.role).toBeNull();
        expect(numberButtons[0].props['aria-label']).toBeNull();
        (numberButtons[0].props.onClick as () => void)();
        (clearButtons[0].props.onClick as () => void)();
        expect(numberStep).toHaveBeenCalledTimes(2);
        expect(clearInput).toHaveBeenCalledTimes(2);
        accessibility.value = true;
        await Vue.nextTick();
        expect(setAccessibilityEnabled).toHaveBeenLastCalledWith(true);
        expect(input.props['aria-label']).toBe('输入内容');
        expect(textarea.props['aria-label']).toBe('Canvas textarea');
        expect(picker.props['aria-label']).toBe('Select date');
        expect(numberButtons[0].props.role).toBe('button');
        expect(numberButtons[0].props['aria-label']).toBe('Increase number');
        expect(video.props.style).toMatchObject({
            width: '120px',
            height: '80px',
            transform: 'matrix(1,0,0,1,20,70)',
        });
        (video.props.onPlay as () => void)();
        (video.props.onTimeupdate as (event: unknown) => void)({
            detail: { currentTime: 3, duration: 10 },
        });
        expect(videoLoad).toHaveBeenCalledWith(null);
        expect(videoTime).toHaveBeenCalledWith(3, 10);
        expect(videoPausedChange).toHaveBeenCalledWith(false);
        videoX = 40;
        videoNode.props.visible = false;
        videoNode.props.muted = false;
        if (!frame) throw new Error('Canvas frame handler was not installed');
        frame(1, {});
        await Vue.nextTick();
        expect(video.props.muted).toBe(false);
        expect(video.props.style).toMatchObject({
            transform: 'matrix(1,0,0,1,40,70)',
            display: 'none',
        });
        videoNode.props.muted = true;
        frame(2, {});
        await Vue.nextTick();
        expect(video.props.muted).toBe(true);
        bridge.update(
            'input:example',
            { ...inputProps, value: '你好' },
            {
                ...layout,
                transform: [1, 0, 0, 1, 32, 60],
                visible: false,
            },
        );
        await Vue.nextTick();
        expect(input.props.style).toMatchObject({
            transform: 'matrix(1,0,0,1,32,60)',
            display: 'none',
        });
        bridge.destroy();
        await Vue.nextTick();
        expect(root.children[0].children.some((node) => node.type === 'input')).toBe(false);
        const updateCount = updates.mock.calls.length;
        bridge.syncAccessibility({ controls: [], order: [] });
        await Vue.nextTick();
        expect(updates).toHaveBeenCalledTimes(updateCount);
        app.unmount();
        expect(() => carouselController.next()).toThrow('not attached');

        miniProgram = true;
        const miniRoot = new HostNode('root');
        const miniApp = renderer.createApp(componentModule.exports.default, {
            width: 320,
            height: 180,
            nodes: [],
        });
        miniApp.mount(miniRoot);
        await Vue.nextTick();
        await Vue.nextTick();
        const miniInput = miniRoot.children[0].children.find((node) => node.type === 'input');
        const miniTextarea = miniRoot.children[0].children.find((node) => node.type === 'textarea');
        expect(miniInput?.props.style).toMatchObject({ color: '#123456' });
        expect(miniTextarea?.props.style).toMatchObject({ color: '#123456' });
        expect(miniTextarea?.props['placeholder-style']).toBe('color: #abcdef');
        expect(miniInput?.props['cursor-color']).toBe('#123456');
        if (!bridge) throw new Error('Mini-program input bridge was not mounted');
        bridge.update(
            'textarea:example',
            { value: '', rows: 3, color: '#ffffff' },
            { ...layout, height: 75 },
        );
        await Vue.nextTick();
        expect(miniTextarea?.props.style).toMatchObject({ color: '#ffffff' });
        bridge.update('textarea:example', { value: '', rows: 3 }, { ...layout, height: 75 });
        await Vue.nextTick();
        expect(miniTextarea?.props.style).toMatchObject({ color: '#123456' });
        miniApp.unmount();
        miniProgram = false;
        appPlatform = true;
        const appRoot = new HostNode('root');
        const nativeApp = renderer.createApp(componentModule.exports.default, {
            width: 320,
            height: 180,
            nodes: [],
        });
        nativeApp.mount(appRoot);
        await Vue.nextTick();
        await Vue.nextTick();
        const appTextarea = appRoot.children[0].children.find((node) => node.type === 'textarea');
        expect(appTextarea?.props.style).toMatchObject({ color: '#123456' });
        expect(appTextarea?.props['placeholder-style']).toBe('color: #abcdef');
        nativeApp.unmount();
        appPlatform = false;

        const firstRoot = new HostNode('root');
        const secondRoot = new HostNode('root');
        const canvasProps = { width: 320, height: 180, nodes: [] };
        const firstApp = renderer.createApp(componentModule.exports.default, canvasProps);
        const secondApp = renderer.createApp(componentModule.exports.default, canvasProps);
        firstApp.mount(firstRoot);
        secondApp.mount(secondRoot);
        const firstCanvas = firstRoot.children[0].children.find((node) => node.type === 'canvas');
        const secondCanvas = secondRoot.children[0].children.find((node) => node.type === 'canvas');
        expect(firstCanvas?.props.id).toBeTruthy();
        expect(secondCanvas?.props.id).not.toBe(firstCanvas?.props.id);
        firstApp.unmount();
        secondApp.unmount();
        const customRoot = new HostNode('root');
        const customApp = renderer.createApp(componentModule.exports.default, {
            ...canvasProps,
            canvasId: 'custom-canvas',
        });
        customApp.mount(customRoot);
        const customCanvas = customRoot.children[0].children.find((node) => node.type === 'canvas');
        expect(customCanvas?.props.id).toBe('custom-canvas');
        customApp.unmount();
    });

    it('forwards mouse gestures with measured bounds without duplicating touch events', async () => {
        expectTypeOf<InstanceType<typeof WCanvas>>().toMatchTypeOf<UniAppCanvasHandle>();
        const pointerDown = vi.fn();
        const pointerMove = vi.fn();
        const pointerUp = vi.fn();
        const pointerLeave = vi.fn();
        const wheel = vi.fn();
        let frameScheduler:
            | {
                  requestAnimationFrame?: (callback: FrameRequestCallback) => number;
                  cancelAnimationFrame?: (handle: number) => void;
              }
            | undefined;
        class FakeEngine {
            scene = { traverse: () => {} };
            constructor(...args: unknown[]) {
                frameScheduler = args[6] as typeof frameScheduler;
            }
            pointerDown = pointerDown;
            pointerMove = pointerMove;
            pointerUp = pointerUp;
            pointerLeave = pointerLeave;
            wheel = wheel;
            setStaticCacheEnabled() {}
            update() {}
            render() {}
            start() {}
            destroy() {}
        }
        class FakeInputBridge {
            entries() {
                return [];
            }
            videoEntries() {
                return [];
            }
            destroy() {}
        }
        const filename = resolve('src/canvas-ui/uniapp/WCanvas.uvue');
        const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), { filename });
        expect(errors).toEqual([]);
        const script = compileScript(descriptor, { id: 'wcanvas-test', inlineTemplate: true });
        const js = ts.transpileModule(script.content, {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
        }).outputText;
        const modules: Record<string, unknown> = {
            vue: Vue,
            '../engine': { CanvasEngine: FakeEngine },
            '../engine/accessibility': { accessibilityId: () => 'number' },
            '../engine/nodes': {},
            '../engine/transform': {},
            '../input-bridge': { overlayTextStyle: () => ({}) },
            '../components/Input/size': { inputClearBounds: () => ({ x: 0 }) },
            '../components/InputNumber/inputNumber': { NUMBER_BUTTON_WIDTH: 24 },
            '../components/shared': { isInputKind },
            '../components/Input/textarea-layout': { measureTextareaLayout: () => null },
            '../image-assets': { registerCanvasImageProvider: vi.fn() },
            '../components/draw-utils': { setCanvasThemeColors: vi.fn() },
            './image-assets': {},
            './canvas-export': canvasExport,
            './input-events': inputEvents,
            './carousel-bindings': carouselBindings,
            './video-events': videoEvents,
            './touch-scroll': touchScroll,
            '../web/touch': webTouchModule,
            './scroll-regions': scrollRegions,
            './theme': {
                resolveUniThemePalette: () => ({}),
                subscribeUniThemeChange: () => () => {},
            },
            './NativeDatePicker.uvue': Vue.defineComponent({}),
            './NativeTextControl.uvue': NativeTextControlStub,
            './NativeVideo.uvue': NativeVideoStub,
            './input-font': { withMiniProgramInputFontFamily: (nodes: unknown[]) => nodes },
            './runtime': {
                createUniFrameScheduler,
                createWCanvasId,
                getTouchPoint: (event: { touches?: unknown[] }) => event.touches?.[0],
                touchCoordinates: (point: { clientX: number; clientY: number }) => ({
                    x: point.clientX,
                    y: point.clientY,
                }),
                getUniPixelRatio: () => 1,
                isUniMiniProgram: () => false,
                isUniNativeTextPlatform: () => false,
                registerUniGlassSurface: () => undefined,
                UniInputBridge: FakeInputBridge,
            },
        };
        const componentModule = { exports: {} as { default?: Vue.Component } };
        const loadModule = (name: string) => {
            if (!(name in modules)) throw new Error(`Unexpected dependency: ${name}`);
            return modules[name];
        };
        new Function('require', 'module', 'exports', js)(
            loadModule,
            componentModule,
            componentModule.exports,
        );
        const component = componentModule.exports.default;
        if (!component) throw new Error('WCanvas component was not compiled');
        vi.stubGlobal('Element', HostNode);
        let boundsCallback:
            | ((bounds: { left: number; top: number; width: number; height: number }) => void)
            | undefined;
        const query = {
            in: () => query,
            select: () => query,
            boundingClientRect: (callback: typeof boundsCallback) => {
                boundsCallback = callback;
                return query;
            },
            exec: () => {},
        };
        const exportBlob = new Blob(['canvas']);
        const cancelFrame = vi.fn();
        const nativeCanvas = { width: 0, height: 0 };
        const getContext = vi.fn(() => ({ canvas: nativeCanvas, scale() {} }));
        const nativeCanvasContext = {
            getContext,
            toDataURL: () => 'data:image/png;base64,canvas',
            toBlob: (callback: (blob: Blob) => void) => callback(exportBlob),
            requestAnimationFrame: (callback: FrameRequestCallback) => {
                callback(42);
                return 7;
            },
            cancelAnimationFrame: cancelFrame,
        };
        vi.stubGlobal('uni', {
            createCanvasContextAsync: ({ success }: { success: (context: unknown) => void }) =>
                success(nativeCanvasContext),
            createSelectorQuery: () => query,
        });
        const root = new HostNode('root');
        const app = renderer.createApp(component, { width: 320, height: 180, nodes: [] });
        const handle = app.mount(root) as Vue.ComponentPublicInstance & UniAppCanvasHandle;
        expect(handle.getCanvas()).toBeNull();
        expect(() => handle.toDataURL()).toThrow('not initialized');
        await Vue.nextTick();
        await Vue.nextTick();
        expect(getContext).toHaveBeenCalledOnce();
        expect(getContext).toHaveBeenCalledWith('2d');
        expect(handle.getCanvas()).toBe(nativeCanvas);
        expect(getContext).toHaveBeenCalledOnce();
        expect(handle.toDataURL()).toBe('data:image/png;base64,canvas');
        await expect(handle.toBlob()).resolves.toBe(exportBlob);
        const callback = vi.fn();
        expect(frameScheduler?.requestAnimationFrame?.(callback)).toBe(7);
        expect(callback).toHaveBeenCalledWith(42);
        frameScheduler?.cancelAnimationFrame?.(7);
        expect(cancelFrame).toHaveBeenCalledWith(7);
        const canvas = root.children[0].children.find((node) => node.type === 'canvas');
        if (!canvas) throw new Error('WCanvas did not render a canvas');
        const event = {
            currentTarget: canvas,
            clientX: 140,
            clientY: 310,
            pointerId: 7,
            pointerType: 'mouse',
            pressure: 0.5,
            isPrimary: true,
            button: 0,
            buttons: 1,
            preventDefault: vi.fn(),
        };
        (canvas.props.onPointerdown as (event: unknown) => void)(event);
        (canvas.props.onPointermove as (event: unknown) => void)(event);
        (canvas.props.onPointerup as (event: unknown) => void)(event);
        (canvas.props.onPointerleave as (event: unknown) => void)(event);
        expect(pointerDown).toHaveBeenCalledOnce();
        expect(pointerMove).toHaveBeenCalledOnce();
        expect(pointerUp).toHaveBeenCalledOnce();
        expect(pointerLeave).toHaveBeenCalledWith('mouse');
        expect(canvas.setPointerCapture).toHaveBeenCalledWith(7);
        expect(pointerDown.mock.calls[0][0].currentTarget.getBoundingClientRect()).toEqual({
            left: 100,
            top: 200,
            width: 320,
            height: 180,
        });
        const wheelEvent = { ...event, deltaY: 120 };
        (canvas.props.onWheel as (event: unknown) => void)(wheelEvent);
        expect(wheel).toHaveBeenCalledOnce();
        expect(wheel.mock.calls[0][0]).toMatchObject({
            clientX: 140,
            clientY: 310,
            deltaY: 120,
        });
        expect(wheel.mock.calls[0][0].currentTarget.getBoundingClientRect()).toEqual({
            left: 100,
            top: 200,
            width: 320,
            height: 180,
        });
        expect(event.preventDefault).not.toHaveBeenCalled();
        wheel.mock.calls[0][0].preventDefault();
        expect(event.preventDefault).toHaveBeenCalledOnce();
        (canvas.props.onPointerdown as (event: unknown) => void)({
            ...event,
            pointerType: 'touch',
        });
        expect(pointerDown).toHaveBeenCalledOnce();
        const touch = { touches: [{ clientX: 140, clientY: 310 }] };
        (canvas.props.onTouchstart as (event: unknown) => void)(touch);
        (canvas.props.onTouchmove as (event: unknown) => void)(touch);
        (canvas.props.onTouchend as (event: unknown) => void)(touch);
        expect(pointerDown).toHaveBeenCalledOnce();
        if (!boundsCallback) throw new Error('Touch bounds were not requested');
        boundsCallback({ left: 50, top: 60, width: 320, height: 180 });
        expect(pointerDown).toHaveBeenCalledTimes(2);
        expect(pointerDown.mock.calls[1][0].touchDragEnabled).toBe(false);
        expect(pointerMove).toHaveBeenCalledTimes(2);
        expect(pointerUp).toHaveBeenCalledTimes(2);
        expect(pointerDown.mock.calls[1][0].currentTarget.getBoundingClientRect()).toEqual({
            left: 50,
            top: 60,
            width: 320,
            height: 180,
        });
        const webTouch = {
            ...touch,
            currentTarget: {
                getBoundingClientRect: () =>
                    Object.create({
                        left: 100,
                        top: 200,
                        width: 320,
                        height: 180,
                    }),
            },
        };
        (canvas.props.onTouchstart as (event: unknown) => void)(webTouch);
        (canvas.props.onTouchmove as (event: unknown) => void)(webTouch);
        (canvas.props.onTouchend as (event: unknown) => void)(webTouch);
        expect(pointerDown).toHaveBeenCalledTimes(3);
        expect(pointerMove).toHaveBeenCalledTimes(3);
        expect(pointerUp).toHaveBeenCalledTimes(3);
        expect(pointerDown.mock.calls[2][0].currentTarget.getBoundingClientRect()).toEqual({
            left: 100,
            top: 200,
            width: 320,
            height: 180,
        });
        app.unmount();
        expect(handle.getCanvas()).toBeNull();
        expect(() => handle.toDataURL()).toThrow('not initialized');

        const miniTouch = { down: vi.fn(), move: vi.fn(), up: vi.fn(), clear: vi.fn() };
        modules['./touch-scroll'] = { createUniTouchScroll: () => miniTouch };
        modules['./scroll-regions'] = {
            uniScrollRegions: () => [
                {
                    id: 'grid',
                    layout: {
                        width: 100,
                        height: 80,
                        transform: [1, 0, 0, 1, 20, 30],
                        visible: true,
                    },
                },
            ],
        };
        modules['./runtime'] = {
            ...(modules['./runtime'] as object),
            isUniMiniProgram: () => true,
            isUniNativeTextPlatform: () => true,
        };
        const miniModule = { exports: {} as { default?: Vue.Component } };
        new Function('require', 'module', 'exports', js)(
            loadModule,
            miniModule,
            miniModule.exports,
        );
        if (!miniModule.exports.default) throw new Error('Mini-program WCanvas did not compile');
        const miniComponent = miniModule.exports.default;
        const touchEnabled = Vue.ref(true);
        const miniRoot = new HostNode('root');
        const miniApp = renderer.createApp({
            setup: () => () =>
                Vue.h(miniComponent, {
                    width: 320,
                    height: 180,
                    nodes: [],
                    touchEnabled: touchEnabled.value,
                }),
        });
        miniApp.mount(miniRoot);
        await Vue.nextTick();
        await Vue.nextTick();
        const region = miniRoot.children[0].children.find(
            (node) => node.type === 'view' && typeof node.props.onTouchmove === 'function',
        );
        if (!region) throw new Error('Mini-program scroll region was not mounted');
        expect(region.props['aria-hidden']).toBeNull();
        expect(region.props.style).toMatchObject({
            width: '100px',
            height: '80px',
            transform: 'matrix(1,0,0,1,20,30)',
        });
        const stopPropagation = vi.fn();
        const regionTouch = { ...touch, currentTarget: region, stopPropagation };
        (region.props.onTouchstart as (event: unknown) => void)(regionTouch);
        touchEnabled.value = false;
        await Vue.nextTick();
        (region.props.onTouchmove as (event: unknown) => void)(regionTouch);
        (region.props.onTouchend as (event: unknown) => void)(regionTouch);
        expect(stopPropagation).toHaveBeenCalledOnce();
        if (!boundsCallback) throw new Error('Canvas bounds were not requested for the region');
        boundsCallback({ left: 50, top: 60, width: 320, height: 180 });
        expect(miniTouch.down).toHaveBeenCalledOnce();
        expect(miniTouch.move).toHaveBeenCalledOnce();
        expect(miniTouch.up).toHaveBeenCalledOnce();
        expect(miniTouch.down.mock.calls[0][0].currentTarget.getBoundingClientRect()).toEqual({
            left: 50,
            top: 60,
            width: 320,
            height: 180,
        });
        expect(miniTouch.down.mock.calls[0][0].touchDragEnabled).toBe(true);
        expect(miniTouch.move.mock.calls[0][0].touchDragEnabled).toBe(true);
        expect(miniTouch.up.mock.calls[0][0].touchDragEnabled).toBe(true);
        const miniCanvas = miniRoot.children[0].children.find((node) => node.type === 'canvas');
        if (!miniCanvas) throw new Error('Mini-program Canvas was not mounted');
        const directTouch = {
            ...touch,
            currentTarget: {
                getBoundingClientRect: () => ({ left: 50, top: 60, width: 320, height: 180 }),
            },
        };
        const downCount = pointerDown.mock.calls.length;
        (miniCanvas.props.onTouchstart as (event: unknown) => void)(directTouch);
        touchEnabled.value = true;
        await Vue.nextTick();
        (miniCanvas.props.onTouchmove as (event: unknown) => void)(directTouch);
        (miniCanvas.props.onTouchend as (event: unknown) => void)(directTouch);
        expect(miniTouch.down).toHaveBeenCalledOnce();
        expect(pointerDown).toHaveBeenCalledTimes(downCount + 1);
        expect(pointerDown.mock.calls[downCount][0].touchDragEnabled).toBe(false);
        expect(pointerMove.mock.calls.at(-1)?.[0].touchDragEnabled).toBe(false);
        expect(pointerUp.mock.calls.at(-1)?.[0].touchDragEnabled).toBe(false);
        (miniCanvas.props.onTouchstart as (event: unknown) => void)(directTouch);
        expect(miniTouch.down).toHaveBeenCalledTimes(2);
        expect(miniTouch.down.mock.calls.at(-1)?.[0].touchDragEnabled).toBe(true);
        (miniCanvas.props.onTouchend as (event: unknown) => void)(directTouch);
        miniApp.unmount();
    });
});
