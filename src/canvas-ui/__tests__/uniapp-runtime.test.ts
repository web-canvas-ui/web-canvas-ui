import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    getTouchPoint,
    getUniPixelRatio,
    touchCoordinates,
    UniInputBridge,
    type UniTouchEvent,
} from '../uniapp/runtime';
import { message } from '../uniapp/apis';
import { registerUniAppMessageHost, uniAppMessages } from '../uniapp/message';
import { CanvasEngine } from '../engine';
import { h } from 'vue';
import { GlassTabs } from '../uniapp/components';
import { compileVueChildren } from '../uniapp/compile';
import { getCanvasImage, registerCanvasImageProvider, subscribeCanvasImage } from '../image-assets';
import { UniAppImageProvider } from '../uniapp/image-assets';
import type { CanvasPointerEvent, InputEvents, InputLayout, TextControlProps } from '../types';

afterEach(() => {
    message.destroy();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe('UniApp runtime adapter', () => {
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
            props: { value: 'updated' },
        });
        expect(changes).toContainEqual({ value: 'after', cursor: 5 });
        dispose();
        expect(bridge.entries()).toEqual([]);
    });
});
