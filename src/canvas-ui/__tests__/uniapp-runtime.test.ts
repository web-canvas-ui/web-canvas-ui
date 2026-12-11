import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    getTouchPoint,
    touchCoordinates,
    UniInputBridge,
    type UniTouchEvent,
} from '../uniapp/runtime';
import { message } from '../uniapp/apis';
import type { InputEvents, InputLayout, TextControlProps } from '../types';

afterEach(() => {
    message.destroy();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe('UniApp runtime adapter', () => {
    it('uses uni.showToast instead of the shared DOM message host', () => {
        const showToast = vi.fn();
        const hideToast = vi.fn();
        vi.stubGlobal('uni', { showToast, hideToast });
        vi.useFakeTimers();

        const handle = message.success('Saved', { duration: 2 });

        expect(showToast).toHaveBeenCalledWith(
            expect.objectContaining({
                title: 'Saved',
                icon: 'success',
                duration: 2000,
            }),
        );
        handle.close();
        expect(hideToast).toHaveBeenCalledOnce();
        message.info('Again', { duration: 0 });
        message.destroy();
        expect(hideToast).toHaveBeenCalledTimes(2);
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

    it('reports unsupported platform input instead of silently succeeding', () => {
        const bridge = new UniInputBridge();

        expect(() => bridge.pickFiles(undefined, false, () => {})).toThrow(
            'File selection is not configured for UniApp',
        );
    });

    it('converts every uni.chooseFile result into a shared File-compatible value', () => {
        const chooseFile = vi.fn((options: {
            success(result: {
                tempFiles: Array<{ name: string; path: string; size: number; type: string }>;
            }): void;
        }) =>
            options.success({
                tempFiles: [
                    { name: 'cover.png', path: '/tmp/cover.png', size: 12, type: 'image' },
                    { name: 'clip.mp4', path: '/tmp/clip.mp4', size: 34, type: 'video' },
                ],
            }),
        );
        vi.stubGlobal('uni', { chooseFile });
        const selected = vi.fn();

        new UniInputBridge().pickFiles('image/*,.mp4', true, selected);

        const files = selected.mock.calls[0][0];
        expect(files).toHaveLength(2);
        expect(files[0]).toMatchObject({
            name: 'cover.png',
            size: 12,
            type: 'image/png',
            path: '/tmp/cover.png',
        });
        expect(files[1]).toMatchObject({
            name: 'clip.mp4',
            size: 34,
            type: 'video/mp4',
            path: '/tmp/clip.mp4',
        });
        expect(chooseFile).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'all', count: 100, extension: ['mp4'] }),
        );
    });

    it('binds native video commands to the uni video context', () => {
        const play = vi.fn();
        const pause = vi.fn();
        const seek = vi.fn();
        const requestFullScreen = vi.fn();
        vi.stubGlobal('uni', {
            createVideoContext: () => ({ play, pause, seek, requestFullScreen }),
        });
        const bridge = new UniInputBridge();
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
