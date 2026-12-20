import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compileScript, parse } from '@vue/compiler-sfc';
import ts from 'typescript';
import * as Vue from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { overlayTextStyle } from '../input-bridge';
import { inputClearBounds } from '../components/Input/size';
import { UniInputBridge } from '../uniapp/runtime';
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
        if (child.parent) child.parent.children = child.parent.children.filter((node) => node !== child);
    },
    parentNode: (element) => element.parent,
    nextSibling: () => null,
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('WCanvas browser pointer events', () => {
    it('positions a native input over the canvas and forwards its input and focus', async () => {
        const events: InputEvents = {
            input: vi.fn(),
            selection: vi.fn(),
            focus: vi.fn(),
            blur: vi.fn(),
            scroll: vi.fn(),
            nativeCaret: vi.fn(),
        };
        const textareaInput = vi.fn();
        const dateInput = vi.fn();
        const numberInput = vi.fn();
        const videoLoad = vi.fn();
        const videoTime = vi.fn();
        const videoPausedChange = vi.fn();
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
                _workerVideoId: 'video:example', width: 120, height: 80,
                controls: true, visible: true, onPausedChange: videoPausedChange,
            },
        };
        class FakeEngine {
            scene = { traverse: (visit: (node: typeof videoNode) => void) => visit(videoNode) };
            constructor(_context: unknown, inputBridge: UniInputBridge, onFrame: typeof frame) {
                bridge = inputBridge;
                frame = onFrame;
            }
            update() {
                bridge?.mount('input:example', inputProps, layout, events);
                bridge?.mount('textarea:example', { value: '', rows: 3 }, { ...layout, height: 75 }, {
                    ...events, input: textareaInput,
                });
                bridge?.mount('inputNumber:example', { value: '2' }, layout, {
                    ...events, input: numberInput,
                });
                bridge?.mount('datePicker:example', { value: '', minDate: '2020-01-01' }, layout, {
                    ...events, input: dateInput,
                });
                bridge?.mountVideo('video:example', 'test.mp4', videoLoad, videoTime, vi.fn());
            }
            setStaticCacheEnabled() {}
            requestRender() {}
            render() {}
            start() {}
            destroy() {}
        }
        const filename = resolve('components/canvas-ui/uniapp/WCanvas.uvue');
        const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), { filename });
        expect(errors).toEqual([]);
        const script = compileScript(descriptor, { id: 'wcanvas-input-test', inlineTemplate: true });
        const js = ts.transpileModule(script.content, {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
        }).outputText;
        const modules: Record<string, unknown> = {
            vue: Vue,
            '../engine': { CanvasEngine: FakeEngine },
            '../engine/nodes': {
                activeDialog: () => null,
                textControlLayout: (node: typeof videoNode, value: InputLayout) => ({
                    ...value, visible: node.props.visible,
                }),
            },
            '../engine/transform': { nodeTransform: () => [1, 0, 0, 1, videoX, 70] },
            '../image-assets': { registerCanvasImageProvider: vi.fn() },
            '../input-bridge': { overlayTextStyle },
            '../components/Input/size': { inputClearBounds },
            '../components/InputNumber/inputNumber': { NUMBER_BUTTON_WIDTH: 24 },
            '../components/Input/textarea-layout': { measureTextareaLayout: () => null },
            './image-assets': {},
            './NativeDatePicker.uvue': Vue.defineComponent({
                props: ['value', 'start', 'end', 'disabled'],
                emits: ['open', 'change', 'cancel'],
                setup: (props, { attrs, emit }) => () => Vue.h('picker-control', {
                    ...attrs, ...props, onOpen: () => emit('open'),
                    onChange: (event: unknown) => emit('change', event),
                    onCancel: () => emit('cancel'),
                }),
            }),
            './runtime': { UniInputBridge, getUniPixelRatio: () => 1 },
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
        const app = renderer.createApp(componentModule.exports.default, {
            width: 320, height: 180, nodes: [],
        });
        app.mount(root);
        await Vue.nextTick();
        await Vue.nextTick();
        const input = root.children[0].children.find((node) => node.type === 'input');
        if (!input || !bridge) throw new Error('Native input was not mounted');
        expect(input.props.style).toMatchObject({
            width: '200px', height: '35px', transform: 'matrix(1,0,0,1,16,40)',
            color: 'transparent', display: 'block',
        });
        expect(events.nativeCaret).toHaveBeenCalledWith(true);
        (input.props.onFocus as () => void)();
        (input.props.onInput as (event: unknown) => void)({ detail: { value: '你好', cursor: 2 } });
        await Vue.nextTick();
        expect(events.focus).toHaveBeenCalledOnce();
        expect(events.input).toHaveBeenCalledWith('你好', 2);
        expect(input.props.value).toBe('你好');
        expect(input.props.style).toMatchObject({ width: '172px' });
        const inputs = root.children[0].children.filter((node) => node.type === 'input');
        expect(inputs).toHaveLength(2);
        expect(inputs[1].props.style).toMatchObject({ width: '176px' });
        (inputs[1].props.onInput as (event: unknown) => void)({ detail: { value: '3.5', cursor: 3 } });
        expect(numberInput).toHaveBeenCalledWith('3.5', 3);
        const textarea = root.children[0].children.find((node) => node.type === 'textarea');
        if (!textarea) throw new Error('Native textarea was not mounted');
        expect(textarea.props.style).toMatchObject({ height: '75px' });
        (textarea.props.onInput as (event: unknown) => void)({ detail: { value: '多行', cursor: 2 } });
        expect(textareaInput).toHaveBeenCalledWith('多行', 2);
        const picker = root.children[0].children.find((node) => node.type === 'picker-control');
        if (!picker) throw new Error('Native date picker was not mounted');
        (picker.props.onOpen as () => void)();
        (picker.props.onChange as (event: unknown) => void)({ detail: { value: '2026/1/2' } });
        expect(dateInput).toHaveBeenCalledWith('2026-01-02', 10);
        await Vue.nextTick();
        const video = root.children[0].children.find((node) => node.type === 'video');
        if (!video) throw new Error('Native video was not mounted');
        expect(video.props.style).toMatchObject({
            width: '120px', height: '80px', transform: 'matrix(1,0,0,1,20,70)',
        });
        (video.props.onPlay as () => void)();
        (video.props.onTimeupdate as (event: unknown) => void)({ detail: { currentTime: 3, duration: 10 } });
        expect(videoLoad).toHaveBeenCalledWith(null);
        expect(videoTime).toHaveBeenCalledWith(3, 10);
        expect(videoPausedChange).toHaveBeenCalledWith(false);
        videoX = 40;
        videoNode.props.visible = false;
        if (!frame) throw new Error('Canvas frame handler was not installed');
        frame(1, {});
        await Vue.nextTick();
        expect(video.props.style).toMatchObject({
            transform: 'matrix(1,0,0,1,40,70)', display: 'none',
        });
        bridge.update('input:example', { ...inputProps, value: '你好' }, {
            ...layout, transform: [1, 0, 0, 1, 32, 60], visible: false,
        });
        await Vue.nextTick();
        expect(input.props.style).toMatchObject({
            transform: 'matrix(1,0,0,1,32,60)', display: 'none',
        });
        app.unmount();
    });

    it('forwards mouse gestures with measured bounds without duplicating touch events', async () => {
        const pointerDown = vi.fn();
        const pointerMove = vi.fn();
        const pointerUp = vi.fn();
        const pointerLeave = vi.fn();
        class FakeEngine {
            pointerDown = pointerDown;
            pointerMove = pointerMove;
            pointerUp = pointerUp;
            pointerLeave = pointerLeave;
            setStaticCacheEnabled() {}
            update() {}
            render() {}
            start() {}
            destroy() {}
        }
        class FakeInputBridge {
            entries() { return []; }
            videoEntries() { return []; }
            destroy() {}
        }
        const filename = resolve('components/canvas-ui/uniapp/WCanvas.uvue');
        const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), { filename });
        expect(errors).toEqual([]);
        const script = compileScript(descriptor, { id: 'wcanvas-test', inlineTemplate: true });
        const js = ts.transpileModule(script.content, {
            compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
        }).outputText;
        const modules: Record<string, unknown> = {
            vue: Vue,
            '../engine': { CanvasEngine: FakeEngine },
            '../engine/nodes': {},
            '../engine/transform': {},
            '../input-bridge': { overlayTextStyle: () => ({}) },
            '../components/Input/size': { inputClearBounds: () => ({ x: 0 }) },
            '../components/InputNumber/inputNumber': { NUMBER_BUTTON_WIDTH: 24 },
            '../components/Input/textarea-layout': { measureTextareaLayout: () => null },
            '../image-assets': { registerCanvasImageProvider: vi.fn() },
            './image-assets': {},
            './NativeDatePicker.uvue': Vue.defineComponent({}),
            './runtime': {
                getTouchPoint: (event: { touches?: unknown[] }) => event.touches?.[0],
                touchCoordinates: (point: { clientX: number; clientY: number }) => ({
                    x: point.clientX,
                    y: point.clientY,
                }),
                getUniPixelRatio: () => 1,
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
        let boundsCallback: ((bounds: { left: number; top: number; width: number; height: number }) => void) | undefined;
        const query = {
            in: () => query,
            select: () => query,
            boundingClientRect: (callback: typeof boundsCallback) => {
                boundsCallback = callback;
                return query;
            },
            exec: () => {},
        };
        vi.stubGlobal('uni', {
            createCanvasContextAsync: ({ success }: { success: (context: unknown) => void }) =>
                success({ getContext: () => ({ canvas: {}, scale() {} }) }),
            createSelectorQuery: () => query,
        });
        const root = new HostNode('root');
        const app = renderer.createApp(component, { width: 320, height: 180, nodes: [] });
        app.mount(root);
        await Vue.nextTick();
        await Vue.nextTick();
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
        (canvas.props.onPointerdown as (event: unknown) => void)({ ...event, pointerType: 'touch' });
        expect(pointerDown).toHaveBeenCalledOnce();
        const touch = { touches: [{ clientX: 140, clientY: 310 }] };
        (canvas.props.onTouchstart as (event: unknown) => void)(touch);
        (canvas.props.onTouchmove as (event: unknown) => void)(touch);
        (canvas.props.onTouchend as (event: unknown) => void)(touch);
        expect(pointerDown).toHaveBeenCalledOnce();
        if (!boundsCallback) throw new Error('Touch bounds were not requested');
        boundsCallback({ left: 50, top: 60, width: 320, height: 180 });
        expect(pointerDown).toHaveBeenCalledTimes(2);
        expect(pointerMove).toHaveBeenCalledTimes(2);
        expect(pointerUp).toHaveBeenCalledTimes(2);
        expect(pointerDown.mock.calls[1][0].currentTarget.getBoundingClientRect()).toEqual({
            left: 50,
            top: 60,
            width: 320,
            height: 180,
        });
        app.unmount();
    });
});
