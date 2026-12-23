import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    drawVideo,
    formatVideoTime,
    seekVideoTime,
    toggleVideoPlayback,
    videoControlsLayout,
    videoControlsRegion,
    videoSeekRatio,
} from '../components/Video';
import { SceneNode } from '../scene';
import { advanceVideos, enterVideoFullscreen, syncVideos } from '../engine/videos';
import type { ManagedVideo } from '../video-assets';
import { pointerDown, pointerLeave, pointerMove, pointerUp } from '../engine/interaction';
import { findHit } from '../engine/hit-test';
import { EngineState } from '../engine/state';
import type { EngineCore } from '../engine/state';
import type { CanvasPointerEvent } from '../types';

class FakeVideo extends EventTarget {
    preload = '';
    playsInline = false;
    crossOrigin: string | null = null;
    src = '';
    readyState = 0;
    seeking = false;
    currentTime = 0;
    duration = 0;
    videoWidth = 0;
    videoHeight = 0;
    load = vi.fn();
    pause = vi.fn((): void => {
        this.paused = true;
    });
    play = vi.fn((): Promise<void> => {
        this.paused = false;
        return Promise.resolve();
    });
    // A fresh element is paused, like a real one that has not started playback.
    paused = true;
    ended = false;
    muted = false;
    loop = false;
    // With `document` stubbed, a shared measurement context would try to read a 2D context
    // off this element; returning null lets measureTextWidth fall back to its estimate.
    getContext = vi.fn((): null => null);
    removeAttribute(name: string): void {
        if (name === 'crossorigin') this.crossOrigin = null;
        if (name === 'src') this.src = '';
    }
}

afterEach(() => {
    vi.unstubAllGlobals();
});

// --- formatVideoTime ---------------------------------------------------------

describe('formatVideoTime', () => {
    it('formats sub-minute and sub-hour times as M:SS', () => {
        expect(formatVideoTime(0)).toBe('0:00');
        expect(formatVideoTime(9.8)).toBe('0:09');
        expect(formatVideoTime(75)).toBe('1:15');
    });

    it('grows to H:MM:SS once an hour is reached', () => {
        expect(formatVideoTime(3675)).toBe('1:01:15');
    });

    it('clamps non-finite and negative inputs to zero', () => {
        expect(formatVideoTime(Number.NaN)).toBe('0:00');
        expect(formatVideoTime(-20)).toBe('0:00');
    });
});

// --- videoControlsLayout -----------------------------------------------------

describe('videoControlsLayout', () => {
    it('scales the bar with the video height inside the 24-32px range', () => {
        expect(videoControlsLayout(320, 180, 60).bar).toEqual({ y: 150, height: 30 });
        expect(videoControlsLayout(320, 480, 60).bar.height).toBe(32);
        expect(videoControlsLayout(320, 96, 60).bar.height).toBe(24);
    });

    it('reserves the time text and the play toggle out of the track width', () => {
        const layout = videoControlsLayout(320, 180, 60);
        expect(layout.play).toEqual({ x: 4, y: 153, width: 24, height: 24 });
        expect(layout.track.x).toBe(34);
        expect(layout.track.width).toBe(186);
        expect(layout.fullscreen).toEqual({ x: 292, y: 153, width: 24, height: 24 });
    });

    it('collapses the track instead of going negative on a narrow video', () => {
        expect(videoControlsLayout(80, 180, 60).track.width).toBe(0);
    });
});

// --- videoControlsRegion / videoSeekRatio ------------------------------------

describe('videoControlsRegion', () => {
    const layout = videoControlsLayout(320, 180, 60);

    it('maps points to the play toggle and the seek track', () => {
        expect(videoControlsRegion(layout, 16, 165)).toBe('play');
        expect(videoControlsRegion(layout, 100, 165)).toBe('track');
        expect(videoControlsRegion(layout, 300, 165)).toBe('fullscreen');
    });

    it('grabs the thumb a few pixels beyond the visual track', () => {
        expect(videoControlsRegion(layout, layout.track.x + layout.track.width + 4, 165)).toBe(
            'track',
        );
        expect(videoControlsRegion(layout, layout.track.x + layout.track.width + 5, 165)).toBe(
            null,
        );
    });

    it('reports null outside the bar or on its dead zones', () => {
        expect(videoControlsRegion(layout, 16, 100)).toBeNull();
        expect(videoControlsRegion(layout, 275, 165)).toBeNull();
    });

    it('clamps the seek ratio to the track extent', () => {
        expect(videoSeekRatio(layout, -10)).toBe(0);
        expect(videoSeekRatio(layout, 34)).toBe(0);
        expect(videoSeekRatio(layout, 220)).toBe(1);
        expect(videoSeekRatio(layout, 127)).toBeCloseTo(0.5, 5);
    });
});

// --- toggleVideoPlayback / seekVideoTime --------------------------------------

describe('toggleVideoPlayback', () => {
    it('plays a paused element and reports the resulting paused state', () => {
        const video = new FakeVideo();
        video.paused = true;
        const onPausedChange = vi.fn();
        toggleVideoPlayback(video as unknown as HTMLVideoElement, onPausedChange);
        expect(video.play).toHaveBeenCalledOnce();
        expect(onPausedChange).toHaveBeenCalledWith(false);
    });

    it('pauses a playing element', () => {
        const video = new FakeVideo();
        video.paused = false;
        const onPausedChange = vi.fn();
        toggleVideoPlayback(video as unknown as HTMLVideoElement, onPausedChange);
        expect(video.pause).toHaveBeenCalledOnce();
        expect(onPausedChange).toHaveBeenCalledWith(true);
    });
});

describe('seekVideoTime', () => {
    it('seeks to the given ratio of the duration and reports the time', () => {
        const video = new FakeVideo();
        video.duration = 100;
        const onSeek = vi.fn();
        seekVideoTime(video as unknown as HTMLVideoElement, 0.5, onSeek);
        expect(video.currentTime).toBeCloseTo(50, 5);
        expect(onSeek).toHaveBeenCalledWith(video.currentTime);
    });

    it('clamps the target into the media duration', () => {
        const video = new FakeVideo();
        video.duration = 100;
        seekVideoTime(video as unknown as HTMLVideoElement, 1.5);
        expect(video.currentTime).toBe(100);
    });

    it('does nothing before the duration is known', () => {
        const video = new FakeVideo();
        const onSeek = vi.fn();
        seekVideoTime(video as unknown as HTMLVideoElement, 0.5, onSeek);
        expect(video.currentTime).toBe(0);
        expect(onSeek).not.toHaveBeenCalled();
    });
});

describe('native video fullscreen', () => {
    function setupFullscreen() {
        const doc = Object.assign(new EventTarget(), {
            body: { appendChild: vi.fn() },
            fullscreenElement: null as unknown,
        });
        const video = Object.assign(new FakeVideo(), {
            ownerDocument: doc,
            controls: false,
            style: { cssText: '' },
            getAttribute: vi.fn(() => null),
            setAttribute: vi.fn(),
            removeAttribute: vi.fn(),
            remove: vi.fn(),
            requestFullscreen: vi.fn(() => Promise.resolve()),
        });
        const managed = {
            src: 'clip.mp4',
            video,
            frame: undefined,
            captureFrame: vi.fn(),
            dispose: vi.fn(),
        } as unknown as ManagedVideo;
        const onPausedChange = vi.fn();
        const onSeek = vi.fn();
        const onError = vi.fn();
        const node = new SceneNode('video', { onPausedChange, onSeek, onError });
        return { doc, video, managed, node, onPausedChange, onSeek, onError };
    }

    it('uses the existing video, syncs native controls, and cleans up on exit', () => {
        const { doc, video, managed, node, onPausedChange, onSeek } = setupFullscreen();
        enterVideoFullscreen(managed, node);
        expect(doc.body.appendChild).toHaveBeenCalledWith(video);
        expect(video.requestFullscreen).toHaveBeenCalledOnce();
        expect(video.controls).toBe(true);
        expect(video.getAttribute).not.toHaveBeenCalledWith('controlslist');

        doc.fullscreenElement = video;
        doc.dispatchEvent(new Event('fullscreenchange'));
        video.paused = false;
        video.dispatchEvent(new Event('play'));
        expect(node.props.paused).toBe(false);
        expect(onPausedChange).toHaveBeenCalledWith(false);
        node.setProps({ currentTime: 5 });
        video.currentTime = 20;
        video.dispatchEvent(new Event('seeking'));
        video.dispatchEvent(new Event('seeked'));
        expect(node.props.currentTime).toBeUndefined();
        expect(onSeek).toHaveBeenCalledWith(20);

        doc.fullscreenElement = null;
        doc.dispatchEvent(new Event('fullscreenchange'));
        expect(video.remove).toHaveBeenCalledOnce();
        expect(video.controls).toBe(false);
        expect(managed.fullscreenCleanup).toBeUndefined();
        video.dispatchEvent(new Event('pause'));
        expect(onPausedChange).toHaveBeenCalledOnce();
    });

    it('cleans up and reports a rejected fullscreen request', async () => {
        const { video, managed, node, onError } = setupFullscreen();
        video.requestFullscreen.mockRejectedValueOnce(new Error('Permission denied'));
        enterVideoFullscreen(managed, node);
        await Promise.resolve();
        expect(video.remove).toHaveBeenCalledOnce();
        expect(video.controls).toBe(false);
        expect(onError).toHaveBeenCalledWith(
            expect.objectContaining({ message: 'Permission denied' }),
        );
        expect(managed.fullscreenCleanup).toBeUndefined();
    });

    it('does not undo native play, pause or seek before queued media events arrive', () => {
        const { doc, video, managed, node } = setupFullscreen();
        const scene = new SceneNode('root');
        const core = { scene } as EngineCore;
        const state = new EngineState();
        node.setProps({ src: managed.src, paused: true, currentTime: 5, muted: true, loop: true });
        state.videoNodes.push(node);
        state.videoElements.set(node, managed);
        video.muted = true;
        enterVideoFullscreen(managed, node);
        doc.fullscreenElement = video;
        doc.dispatchEvent(new Event('fullscreenchange'));

        video.paused = false;
        video.currentTime = 20;
        advanceVideos(core, state);
        expect(video.paused).toBe(false);
        expect(video.currentTime).toBe(20);
        expect(video.muted).toBe(true);
        expect(video.loop).toBe(true);
        video.dispatchEvent(new Event('play'));
        video.dispatchEvent(new Event('seeking'));

        node.setProps({ autoplay: true });
        video.paused = true;
        advanceVideos(core, state);
        expect(video.paused).toBe(true);

        doc.fullscreenElement = null;
        doc.dispatchEvent(new Event('fullscreenchange'));
        expect(node.props.paused).toBe(true);
        node.setProps({ paused: false, currentTime: 10, autoplay: false });
        advanceVideos(core, state);
        expect(video.paused).toBe(false);
        expect(video.currentTime).toBe(10);
    });

    it('preserves a native unmute when muted is not explicitly controlled', () => {
        const { doc, video, managed, node } = setupFullscreen();
        const scene = new SceneNode('root');
        const core = { scene } as EngineCore;
        const state = new EngineState();
        node.setProps({ src: managed.src });
        state.videoNodes.push(node);
        state.videoElements.set(node, managed);
        video.muted = true;
        enterVideoFullscreen(managed, node);
        doc.fullscreenElement = video;
        doc.dispatchEvent(new Event('fullscreenchange'));

        video.muted = false;
        advanceVideos(core, state);
        expect(video.muted).toBe(false);
        doc.fullscreenElement = null;
        doc.dispatchEvent(new Event('fullscreenchange'));
        advanceVideos(core, state);
        expect(video.muted).toBe(false);
    });

    it.each([true, false])(
        'preserves native mute changes when the muted prop is %s',
        (initialMuted) => {
            const { doc, video, managed, node } = setupFullscreen();
            const scene = new SceneNode('root');
            const core = { scene } as EngineCore;
            const state = new EngineState();
            node.setProps({ src: managed.src, muted: initialMuted });
            state.videoNodes.push(node);
            state.videoElements.set(node, managed);
            video.muted = initialMuted;
            enterVideoFullscreen(managed, node);
            doc.fullscreenElement = video;
            doc.dispatchEvent(new Event('fullscreenchange'));

            video.muted = !initialMuted;
            advanceVideos(core, state);
            expect(video.muted).toBe(!initialMuted);
            video.dispatchEvent(new Event('volumechange'));
            doc.fullscreenElement = null;
            doc.dispatchEvent(new Event('fullscreenchange'));
            advanceVideos(core, state);
            expect(video.muted).toBe(!initialMuted);
        },
    );

    it('uses the native WebKit video fullscreen fallback when standard fullscreen is unavailable', () => {
        const { video, managed, node } = setupFullscreen();
        const enter = vi.fn();
        Object.defineProperty(video, 'requestFullscreen', { value: undefined });
        Object.assign(video, { webkitEnterFullscreen: enter });
        enterVideoFullscreen(managed, node);
        expect(enter).toHaveBeenCalledOnce();
        video.dispatchEvent(new Event('webkitbeginfullscreen'));
        video.dispatchEvent(new Event('webkitendfullscreen'));
        expect(video.remove).toHaveBeenCalledOnce();
        expect(managed.fullscreenCleanup).toBeUndefined();
    });
});

// --- drawVideo controls bar ---------------------------------------------------

function mockContext(): CanvasRenderingContext2D & Record<string, ReturnType<typeof vi.fn>> {
    return {
        save: vi.fn(),
        restore: vi.fn(),
        beginPath: vi.fn(),
        rect: vi.fn(),
        clip: vi.fn(),
        drawImage: vi.fn(),
        fillRect: vi.fn(),
        roundRect: vi.fn(),
        arc: vi.fn(),
        fill: vi.fn(),
        fillText: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        closePath: vi.fn(),
        stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D & Record<string, ReturnType<typeof vi.fn>>;
}

describe('drawVideo controls bar', () => {
    it('shows a centered failure message instead of frames or controls', () => {
        const context = mockContext();
        drawVideo(context, {
            src: 'failed.mp4',
            width: 320,
            height: 180,
            controls: true,
            _videoLoadError: true,
        });
        expect(context.fillRect).toHaveBeenCalledWith(0, 0, 320, 180);
        expect(context.fillText).toHaveBeenCalledExactlyOnceWith(
            'Video failed to load',
            160,
            90,
            304,
        );
        expect(context.drawImage).not.toHaveBeenCalled();
        expect(context.textAlign).toBe('center');
        expect(context.textBaseline).toBe('middle');
    });

    it('uses video theme colors and lets explicit control colors override them', () => {
        const colors: Record<string, string> = {
            '--canvas-ui-video-controls-bar': '#112233',
            '--canvas-ui-video-controls-color': '#445566',
            '--canvas-ui-video-controls-track': '#778899',
        };
        vi.stubGlobal('getComputedStyle', () => ({
            getPropertyValue: (token: string) => colors[token] ?? '',
        }));
        const context = mockContext();
        Object.assign(context, { canvas: { ownerDocument: {} } });
        const barColors: string[] = [];
        const fillColors: string[] = [];
        vi.mocked(context.fillRect).mockImplementation(() =>
            barColors.push(context.fillStyle as string),
        );
        vi.mocked(context.fill).mockImplementation(() =>
            fillColors.push(context.fillStyle as string),
        );
        const props = {
            src: 'themed.mp4',
            width: 320,
            height: 180,
            controls: true,
            _videoElement: new FakeVideo() as unknown as HTMLVideoElement,
        };
        drawVideo(context, props);
        expect(barColors).toEqual(['#112233']);
        expect(fillColors).toContain('#445566');
        expect(fillColors).toContain('#778899');

        barColors.length = 0;
        fillColors.length = 0;
        drawVideo(context, {
            ...props,
            controlsBarColor: '#010203',
            controlsColor: '#040506',
            controlsTrackColor: '#070809',
        });
        expect(barColors).toEqual(['#010203']);
        expect(fillColors).toContain('#040506');
        expect(fillColors).toContain('#070809');
    });

    it('paints the bar, the played track and the time text over the frames', () => {
        const video = new FakeVideo();
        video.readyState = 4;
        video.videoWidth = 320;
        video.videoHeight = 180;
        video.duration = 100;
        video.currentTime = 25;
        vi.stubGlobal('document', { createElement: () => video });
        const context = mockContext();
        drawVideo(context, {
            src: 'clip.mp4',
            width: 320,
            height: 180,
            controls: true,
        });
        expect(context.drawImage).toHaveBeenCalledOnce();
        // The scrim covers the bottom 30px of a 180px-tall node.
        expect(context.fillRect).toHaveBeenCalledWith(0, 150, 320, 30);
        expect(context.fillText).toHaveBeenCalledWith('0:25 / 1:40', expect.any(Number), 165);
    });

    it('paints the controls even before the media metadata arrives', () => {
        const video = new FakeVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const context = mockContext();
        drawVideo(context, { src: 'clip-empty.mp4', width: 320, height: 180, controls: true });
        expect(context.drawImage).not.toHaveBeenCalled();
        expect(context.fillRect).toHaveBeenCalledWith(0, 150, 320, 30);
        expect(context.fillText).toHaveBeenCalledWith('0:00 / 0:00', expect.any(Number), 165);
    });

    it('paints no controls bar without the controls prop', () => {
        const video = new FakeVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const context = mockContext();
        drawVideo(context, { src: 'clip-bare.mp4', width: 320, height: 180 });
        expect(context.fillRect).not.toHaveBeenCalled();
    });

    it('only paints hover controls when they are visible', () => {
        const video = new FakeVideo();
        const context = mockContext();
        const props = {
            src: 'hover.mp4',
            width: 320,
            height: 180,
            controls: true,
            controlsOnHover: true,
            _videoElement: video as unknown as HTMLVideoElement,
        };
        drawVideo(context, props);
        expect(context.fillRect).not.toHaveBeenCalled();
        drawVideo(context, { ...props, _videoControlsVisible: true });
        expect(context.fillRect).toHaveBeenCalledOnce();
    });

    it('paints the pending seek position while a drag is in progress', () => {
        const video = new FakeVideo();
        video.readyState = 4;
        video.videoWidth = 320;
        video.videoHeight = 180;
        video.duration = 100;
        video.currentTime = 25;
        vi.stubGlobal('document', { createElement: () => video });
        const context = mockContext();
        drawVideo(context, {
            src: 'clip-scrub.mp4',
            width: 320,
            height: 180,
            controls: true,
            _videoScrubRatio: 0.5,
        });
        // The bar previews the drag target (0:50), not the element's time (0:25).
        expect(context.fillText).toHaveBeenCalledWith('0:50 / 1:40', expect.any(Number), 165);
    });
});

// --- controls hit testing and pointer gestures ---------------------------------

function makeCanvas(width: number, height: number): HTMLCanvasElement {
    return {
        width,
        height,
        getBoundingClientRect: () => ({ width, height, left: 0, top: 0 }),
        setPointerCapture: vi.fn(),
        releasePointerCapture: vi.fn(),
        hasPointerCapture: vi.fn(() => false),
    } as unknown as HTMLCanvasElement;
}

function makePointerEvent(
    canvas: HTMLCanvasElement,
    x: number,
    y: number,
    pointerType = 'mouse',
): CanvasPointerEvent {
    return {
        currentTarget: canvas,
        clientX: x,
        clientY: y,
        pointerId: 1,
        pointerType,
        preventDefault: vi.fn(),
    } as unknown as CanvasPointerEvent;
}

describe('video controls interaction', () => {
    function setup() {
        const video = new FakeVideo();
        video.duration = 100;
        video.videoWidth = 320;
        video.videoHeight = 180;
        vi.stubGlobal('document', { createElement: () => video });
        const scene = new SceneNode('root');
        const state = new EngineState();
        // The pointer pipeline resolves coordinates through `pixelRatio`, so the core must
        // carry one even though only `scene` is used by the video passes themselves.
        const core = { scene, pixelRatio: 1 } as EngineCore;
        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'a',
                    props: { src: 'clip.mp4', controls: true, width: 320, height: 180 },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        return { video, scene, state, core, node: scene.children[0] };
    }

    it('admits a controls video to hit testing and leaves a bare video out', () => {
        setup();
        const scene = new SceneNode('root');
        const core = { scene, pixelRatio: 1 } as EngineCore;
        const canvas = makeCanvas(320, 180);
        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'a',
                    props: { src: 'clip.mp4', controls: true, width: 320, height: 180 },
                    children: [],
                },
            ],
            () => {},
        );
        expect(findHit(core, canvas, 16, 165)?.node).toBe(scene.children[0]);

        scene.syncChildren(
            [{ type: 'video', key: 'a', props: { src: 'clip.mp4' }, children: [] }],
            () => {},
        );
        expect(findHit(core, canvas, 16, 165)).toBeNull();
    });

    it('toggles playback from the play toggle and mirrors the state into the node', () => {
        const { video, scene, state, core, node } = setup();
        const onPausedChange = vi.fn();
        node.setProps({ onPausedChange });
        const canvas = makeCanvas(320, 180);

        pointerDown(core, state, makePointerEvent(canvas, 16, 165));
        expect(video.play).toHaveBeenCalledOnce();
        expect(onPausedChange).toHaveBeenCalledWith(false);
        expect(node.props.paused).toBe(false);
        // The next advance pass agrees with the gesture instead of undoing it.
        expect(scene.dirty).toBe(true);

        video.paused = false;
        pointerDown(core, state, makePointerEvent(canvas, 16, 165));
        expect(video.pause).toHaveBeenCalledOnce();
        expect(onPausedChange).toHaveBeenCalledWith(true);
        expect(node.props.paused).toBe(true);
    });

    it('opens the current video from the fullscreen button and cleans up when removed', () => {
        const { video, scene, state, core, node } = setup();
        const doc = Object.assign(new EventTarget(), {
            body: { appendChild: vi.fn() },
            fullscreenElement: null,
        });
        const requestFullscreen = vi.fn(() => Promise.resolve());
        const remove = vi.fn();
        Object.assign(video, {
            ownerDocument: doc,
            controls: false,
            style: { cssText: '' },
            getAttribute: vi.fn(() => null),
            setAttribute: vi.fn(),
            remove,
            requestFullscreen,
        });
        const onSeek = vi.fn();
        node.setProps({ onSeek });
        const canvas = makeCanvas(320, 180);
        pointerDown(core, state, makePointerEvent(canvas, 304, 165));
        expect(requestFullscreen).toHaveBeenCalledOnce();
        expect(onSeek).not.toHaveBeenCalled();
        scene.syncChildren([], () => {});
        syncVideos(core, state);
        expect(remove).toHaveBeenCalledOnce();
    });

    it('shows hover controls without repeated redraws and preserves them through reconciliation', () => {
        const { scene, state, core, node } = setup();
        node.setProps({ controlsOnHover: true });
        const canvas = makeCanvas(320, 180);
        scene.dirty = false;
        pointerMove(core, state, makePointerEvent(canvas, 100, 80));
        expect(node.props._videoControlsVisible).toBe(true);
        expect(scene.dirty).toBe(true);
        scene.dirty = false;
        pointerMove(core, state, makePointerEvent(canvas, 110, 80));
        expect(scene.dirty).toBe(false);

        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'a',
                    props: {
                        src: 'clip.mp4',
                        controls: true,
                        controlsOnHover: true,
                        width: 320,
                        height: 180,
                    },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        expect(node.props._videoControlsVisible).toBe(true);
        pointerLeave(state, 'mouse');
        expect(node.props._videoControlsVisible).toBe(false);
    });

    it('keeps controls visible while dragging outside and hides them after release', () => {
        const { state, core, node } = setup();
        node.setProps({ controlsOnHover: true });
        const canvas = makeCanvas(320, 180);
        pointerMove(core, state, makePointerEvent(canvas, 100, 80));
        pointerDown(core, state, makePointerEvent(canvas, 100, 165));
        pointerLeave(state, 'mouse');
        expect(node.props._videoControlsVisible).toBe(true);
        pointerUp(core, state, makePointerEvent(canvas, 400, 165));
        expect(node.props._videoControlsVisible).toBe(false);
    });

    it('reveals controls on touch, allows their use, and hides them on a body tap', () => {
        const { video, state, core, node } = setup();
        node.setProps({ controlsOnHover: true });
        const canvas = makeCanvas(320, 180);
        pointerDown(core, state, makePointerEvent(canvas, 16, 165, 'touch'));
        pointerUp(core, state, makePointerEvent(canvas, 16, 165, 'touch'));
        pointerLeave(state, 'touch');
        expect(node.props._videoControlsVisible).toBe(true);
        expect(video.play).not.toHaveBeenCalled();
        pointerDown(core, state, makePointerEvent(canvas, 16, 165, 'touch'));
        pointerUp(core, state, makePointerEvent(canvas, 16, 165, 'touch'));
        expect(video.play).toHaveBeenCalledOnce();
        pointerDown(core, state, makePointerEvent(canvas, 160, 80, 'touch'));
        expect(node.props._videoControlsVisible).toBe(false);
    });

    it('previews the drag without seeking, and commits exactly one seek on pointer up', () => {
        const { video, state, core, node } = setup();
        const onSeek = vi.fn();
        node.setProps({ onSeek });
        const canvas = makeCanvas(320, 180);
        // The track leaves room for the fullscreen control and time text.
        expect(videoControlsRegion(videoControlsLayout(320, 180, 75.02), 141, 165)).toBe('track');

        pointerDown(core, state, makePointerEvent(canvas, 200, 165));
        expect(state.activeVideo).toBe(node);
        // The drag only previews: the element stays untouched, so unbuffered media is
        // never re-requested on every pointermove.
        expect(video.currentTime).toBe(0);
        expect(onSeek).not.toHaveBeenCalled();
        expect(node.props._videoScrubRatio).toBeGreaterThan(0.9);
        expect(node.props._videoScrubRatio).toBeLessThan(1);

        pointerMove(core, state, makePointerEvent(canvas, 40, 165));
        expect(video.currentTime).toBe(0);
        expect(node.props._videoScrubRatio).toBeGreaterThan(0);
        expect(node.props._videoScrubRatio).toBeLessThan(0.1);
        expect(onSeek).not.toHaveBeenCalled();

        pointerUp(core, state, makePointerEvent(canvas, 40, 165));
        // The seek is applied exactly once, on release.
        expect(video.currentTime).toBeGreaterThan(0);
        expect(video.currentTime).toBeLessThan(10);
        expect(onSeek).toHaveBeenCalledOnce();
        expect(onSeek).toHaveBeenCalledWith(video.currentTime);
        expect(node.props._videoScrubRatio).toBeUndefined();
        // The gesture clears the declarative seek target instead of mirroring its time into
        // it, so the per-frame advance pass cannot pull the element back to a stale value.
        expect(node.props.currentTime).toBeUndefined();
        expect(state.activeVideo).toBeNull();
    });

    it('keeps a touch seek tap but ignores dragging when web touch dragging is disabled', () => {
        const { video, state, core, node } = setup();
        const canvas = makeCanvas(320, 180);
        const touch = (x: number) => ({
            ...makePointerEvent(canvas, x, 165, 'touch'),
            touchDragEnabled: false,
        });
        pointerDown(core, state, touch(200));
        const preview = node.props._videoScrubRatio;
        pointerMove(core, state, touch(40));
        expect(node.props._videoScrubRatio).toBe(preview);
        pointerUp(core, state, touch(40));
        expect(video.currentTime).toBeGreaterThan(90);
    });

    it('drops the pending seek preview when the gesture is cancelled', () => {
        const { video, state, core, node } = setup();
        const onSeek = vi.fn();
        node.setProps({ onSeek });
        const canvas = makeCanvas(320, 180);

        pointerDown(core, state, makePointerEvent(canvas, 200, 165));
        expect(node.props._videoScrubRatio).toBeGreaterThan(0.9);
        pointerUp(core, state, makePointerEvent(canvas, 200, 165), true);
        expect(node.props._videoScrubRatio).toBeUndefined();
        expect(video.currentTime).toBe(0);
        expect(onSeek).not.toHaveBeenCalled();
    });

    it('keeps playback advancing after a scrub instead of re-seeking to the stale target', () => {
        const { video, state, core } = setup();
        const canvas = makeCanvas(320, 180);

        pointerDown(core, state, makePointerEvent(canvas, 200, 165));
        pointerUp(core, state, makePointerEvent(canvas, 200, 165));
        const seekedTo = video.currentTime;
        expect(seekedTo).toBeGreaterThan(90);

        // The element keeps playing after the gesture; the advance pass must leave its
        // moving time alone rather than seek it back to the scrub position every frame.
        video.currentTime = seekedTo + 0.5;
        advanceVideos(core, state);
        expect(video.currentTime).toBeCloseTo(seekedTo + 0.5, 5);
    });

    it('repaints when a paused element finishes seeking', () => {
        const { video, scene, state, core } = setup();
        const canvas = makeCanvas(320, 180);

        pointerDown(core, state, makePointerEvent(canvas, 200, 165));
        pointerUp(core, state, makePointerEvent(canvas, 200, 165));
        // The commit repaints once (the time flip), but that repaint paints a still-seeking
        // element. When the media finally arrives, `seeked` must raise another repaint so
        // the paused clip's new frame actually reaches the Canvas instead of staying blank.
        scene.dirty = false;
        video.dispatchEvent(new Event('seeked'));
        expect(scene.dirty).toBe(true);
    });

    it('keeps the previous frame visible during a paused seek and reuses the video element', () => {
        const { video, scene, state, core, node } = setup();
        const frameContext = { drawImage: vi.fn() };
        const frame = {
            width: 0,
            height: 0,
            getContext: vi.fn(() => frameContext),
        };
        vi.stubGlobal('document', { createElement: () => frame });
        video.readyState = 4;
        const canvas = makeCanvas(320, 180);

        pointerDown(core, state, makePointerEvent(canvas, 100, 165));
        pointerUp(core, state, makePointerEvent(canvas, 100, 165));
        expect(frameContext.drawImage).toHaveBeenCalledWith(video, 0, 0);
        expect(node.props._videoFrame).toBe(frame);
        expect(video.load).not.toHaveBeenCalled();

        video.readyState = 1;
        video.seeking = true;
        const context = mockContext();
        drawVideo(context, {
            src: 'clip.mp4',
            width: 320,
            height: 180,
            _videoElement: video as unknown as HTMLVideoElement,
            _videoFrame: frame as unknown as HTMLCanvasElement,
        });
        expect(vi.mocked(context.drawImage).mock.calls[0][0]).toBe(frame);

        // A second seek while the first is buffering retains the last valid frame.
        pointerDown(core, state, makePointerEvent(canvas, 150, 165));
        pointerUp(core, state, makePointerEvent(canvas, 150, 165));
        expect(frameContext.drawImage).toHaveBeenCalledOnce();
        expect(node.props._videoFrame).toBe(frame);

        scene.dirty = false;
        video.dispatchEvent(new Event('canplay'));
        expect(scene.dirty).toBe(true);
        video.readyState = 4;
        video.seeking = false;
        vi.mocked(context.drawImage).mockClear();
        drawVideo(context, {
            src: 'clip.mp4',
            width: 320,
            height: 180,
            _videoElement: video as unknown as HTMLVideoElement,
            _videoFrame: frame as unknown as HTMLCanvasElement,
        });
        expect(vi.mocked(context.drawImage).mock.calls[0][0]).toBe(video);
        syncVideos(core, state);
        expect(state.videoElements.get(node)?.video).toBe(video);
        expect(video.load).not.toHaveBeenCalled();
    });

    it('captures the previous frame before a declarative seek', () => {
        const { video, state, core, node } = setup();
        const frameContext = { drawImage: vi.fn() };
        const frame = { width: 0, height: 0, getContext: vi.fn(() => frameContext) };
        vi.stubGlobal('document', { createElement: () => frame });
        video.readyState = 4;
        node.setProps({ currentTime: 30 });

        advanceVideos(core, state);
        expect(frameContext.drawImage).toHaveBeenCalledWith(video, 0, 0);
        expect(node.props._videoFrame).toBe(frame);
        expect(video.currentTime).toBe(30);
    });

    it('ignores presses on the video body outside the controls regions', () => {
        const { video, state, core, node } = setup();
        const canvas = makeCanvas(320, 180);
        pointerDown(core, state, makePointerEvent(canvas, 160, 90));
        expect(video.play).not.toHaveBeenCalled();
        expect(video.pause).not.toHaveBeenCalled();
        expect(node.props.paused).toBeUndefined();
    });
});
