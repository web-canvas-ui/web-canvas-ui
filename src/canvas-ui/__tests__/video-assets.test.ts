import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    createCanvasVideo,
    peekCanvasVideo,
    releaseCanvasVideo,
    subscribeCanvasVideo,
} from '../video-assets';
import { drawVideo } from '../components/Video';
import { SceneNode } from '../scene';
import { syncVideos, advanceVideos } from '../engine/videos';
import { EngineState } from '../engine/state';
import type { EngineCore } from '../engine/state';
import type { CanvasVideoState } from '../types';
import { WorkerInputBridge } from '../worker/input-bridge';
import { CanvasRenderer } from '../renderer';

class MockVideo extends EventTarget {
    preload = '';
    playsInline = false;
    crossOrigin: string | null = null;
    controlsList = new Set<string>();
    src = '';
    readyState = 0;
    videoWidth = 0;
    videoHeight = 0;
    currentTime = 0;
    duration = 0;
    load = vi.fn();
    pause = vi.fn();
    play = vi.fn((): Promise<void> => Promise.resolve());
    paused = false;
    ended = false;
    muted = false;
    loop = false;

    removeAttribute(name: string): void {
        if (name === 'crossorigin') this.crossOrigin = null;
        if (name === 'src') this.src = '';
        if (name === 'controlslist') this.controlsList.clear();
    }

    getAttribute(name: string): string | null {
        return name === 'controlslist' ? [...this.controlsList].join(' ') || null : null;
    }

    setAttribute(name: string, value: string): void {
        if (name === 'controlslist') this.controlsList = new Set(value.split(/\s+/));
    }
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('advanceVideos node cache', () => {
    it('reports a video load failure without retrying without CORS in worker mode', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const onLoad = vi.fn();
        const managed = createCanvasVideo('worker.mp4', onLoad, vi.fn(), undefined, false);

        expect(video.controlsList.has('noplaybackrate')).toBe(true);
        video.dispatchEvent(new Event('error'));
        expect(video.crossOrigin).toBe('anonymous');
        expect(video.load).not.toHaveBeenCalled();
        expect(onLoad).toHaveBeenCalledWith(expect.any(Error));
        managed.dispose();
    });

    it('mounts and releases videos through the worker bridge with its receiver intact', () => {
        vi.stubGlobal('document', undefined);
        const post = vi.fn();
        const inputBridge = new WorkerInputBridge(post);
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core: EngineCore = {
            scene,
            inputBridge,
            renderer: new CanvasRenderer(),
            context: {} as CanvasRenderingContext2D,
            pixelRatio: 1,
            refreshVirtualGrids: () => {},
        };
        scene.syncChildren(
            [{ type: 'video', key: 'a', props: { src: 'worker.mp4' }, children: [] }],
            () => {},
        );

        syncVideos(core, state);
        expect(post).toHaveBeenCalledWith(
            expect.objectContaining({ method: 'mount-video', src: 'worker.mp4' }),
        );
        expect(scene.children[0].props._videoElement).toBe(
            state.videoElements.get(scene.children[0])?.video,
        );
        expect(state.videoElements.get(scene.children[0])?.video.muted).toBe(true);
        advanceVideos(core, state);
        expect(state.videoFrames.size).toBe(1);

        scene.syncChildren(
            [{ type: 'video', key: 'a', props: { src: 'worker.mp4', muted: false }, children: [] }],
            () => {},
        );
        syncVideos(core, state);
        expect(post).toHaveBeenCalledWith(
            expect.objectContaining({ method: 'video-command', command: 'muted', value: false }),
        );
        scene.syncChildren(
            [{ type: 'video', key: 'a', props: { src: 'worker.mp4' }, children: [] }],
            () => {},
        );
        syncVideos(core, state);
        expect(post).toHaveBeenCalledWith(
            expect.objectContaining({ method: 'video-command', command: 'muted', value: true }),
        );

        scene.syncChildren([], () => {});
        syncVideos(core, state);
        expect(state.videoElements.size).toBe(0);
        expect(state.videoFrames.size).toBe(0);
        expect(post).toHaveBeenCalledWith(expect.objectContaining({ method: 'unmount-video' }));
        inputBridge.destroy();
    });

    it('preserves worker fullscreen mute changes with an explicit muted prop', () => {
        vi.stubGlobal('document', undefined);
        const post = vi.fn();
        const inputBridge = new WorkerInputBridge(post);
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene, inputBridge } as unknown as EngineCore;
        scene.syncChildren(
            [{ type: 'video', key: 'a', props: { src: 'worker.mp4', muted: false }, children: [] }],
            () => {},
        );
        syncVideos(core, state);
        const node = scene.children[0];
        const managed = state.videoElements.get(node);
        if (!managed?.enterFullscreen) throw new Error('Missing worker fullscreen bridge.');
        managed.enterFullscreen();
        const id = String(node.props._workerVideoId);
        const videoState = {
            readyState: 2,
            seeking: false,
            videoWidth: 320,
            videoHeight: 180,
            currentTime: 0,
            duration: 10,
            paused: true,
            ended: false,
            muted: true,
            loop: false,
        };
        post.mockClear();
        inputBridge.handleVideoState(id, { ...videoState, fullscreen: true });
        advanceVideos(core, state);
        inputBridge.handleVideoState(id, { ...videoState, fullscreen: false });
        advanceVideos(core, state);
        expect(managed.video.muted).toBe(true);
        expect(post).not.toHaveBeenCalledWith(
            expect.objectContaining({ method: 'video-command', command: 'muted' }),
        );
        inputBridge.destroy();
    });

    it('repaints worker video frames and visible controls without redrawing idle playback', () => {
        class TestBitmap implements ImageBitmap {
            readonly width = 10;
            readonly height = 10;
            close() {}
        }
        vi.stubGlobal('document', undefined);
        vi.stubGlobal('ImageBitmap', TestBitmap);
        const inputBridge = new WorkerInputBridge(vi.fn());
        const scene = new SceneNode('root');
        const state = new EngineState();
        const onTimeUpdate = vi.fn();
        const core: EngineCore = {
            scene,
            inputBridge,
            renderer: new CanvasRenderer(),
            context: {} as CanvasRenderingContext2D,
            pixelRatio: 1,
            refreshVirtualGrids: () => {},
        };
        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'a',
                    props: {
                        src: 'worker.mp4',
                        controls: true,
                        controlsOnHover: true,
                        onTimeUpdate,
                    },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        const node = scene.children[0];
        const id = String(node.props._workerVideoId);
        const videoState = {
            readyState: 2,
            seeking: false,
            videoWidth: 320,
            videoHeight: 180,
            currentTime: 0,
            duration: 10,
            paused: false,
            ended: false,
            muted: false,
            loop: false,
        };
        inputBridge.handleVideoState(id, videoState);
        advanceVideos(core, state);
        scene.dirty = false;
        advanceVideos(core, state);
        inputBridge.handleVideoState(id, { ...videoState, currentTime: 1 });
        advanceVideos(core, state);
        expect(scene.dirty).toBe(false);
        expect(onTimeUpdate).toHaveBeenLastCalledWith(1, 10);

        scene.traverse((item) => {
            item.dirty = false;
            item.selfDirty = false;
            item.paintOnlyDirty = false;
        });
        const hitRevision = scene.hitRevision;
        inputBridge.handleVideoFrame(id, new TestBitmap(), { ...videoState, currentTime: 1 });
        expect(scene.dirty).toBe(true);
        expect(scene.selfDirty).toBe(false);
        expect(node.selfDirty).toBe(true);
        expect(scene.hitRevision).toBe(hitRevision);

        node.setProps({ _videoControlsVisible: true });
        scene.dirty = false;
        inputBridge.handleVideoState(id, { ...videoState, currentTime: 2 });
        advanceVideos(core, state);
        expect(scene.dirty).toBe(true);
        scene.dirty = false;
        inputBridge.handleVideoState(id, { ...videoState, currentTime: 2, paused: true });
        advanceVideos(core, state);
        expect(scene.dirty).toBe(true);
        scene.dirty = false;
        inputBridge.handleVideoState(id, {
            ...videoState,
            currentTime: 2,
            paused: true,
            duration: 12,
        });
        advanceVideos(core, state);
        expect(scene.dirty).toBe(true);

        scene.dirty = false;
        inputBridge.handleVideoFrame(id, new TestBitmap(), {
            ...videoState,
            currentTime: 3,
            paused: true,
        });
        expect(scene.dirty).toBe(true);

        node.setProps({ controlsOnHover: false, _videoControlsVisible: false });
        advanceVideos(core, state);
        scene.dirty = false;
        inputBridge.handleVideoState(id, { ...videoState, currentTime: 4, paused: true });
        advanceVideos(core, state);
        expect(scene.dirty).toBe(true);
        inputBridge.destroy();
    });

    it('shows worker load failures, preserves them across updates, and clears them on recovery or a new source', () => {
        vi.stubGlobal('document', undefined);
        const inputBridge = new WorkerInputBridge(vi.fn());
        const scene = new SceneNode('root');
        const state = new EngineState();
        const onError = vi.fn();
        const core: EngineCore = {
            scene,
            inputBridge,
            renderer: new CanvasRenderer(),
            context: {} as CanvasRenderingContext2D,
            pixelRatio: 1,
            refreshVirtualGrids: () => {},
        };
        const vnode = (src: string) => ({
            type: 'video' as const,
            key: 'a',
            props: { src, onError },
            children: [],
        });
        scene.syncChildren([vnode('first.mp4')], () => {});
        syncVideos(core, state);
        const node = scene.children[0];
        const id = String(node.props._workerVideoId);
        const videoState = {
            readyState: 0,
            seeking: false,
            videoWidth: 0,
            videoHeight: 0,
            currentTime: 0,
            duration: 0,
            paused: true,
            ended: false,
            muted: false,
            loop: false,
        };
        inputBridge.handleVideoState(id, { ...videoState, error: 'Playback denied' });
        expect(node.props._videoLoadError).not.toBe(true);
        inputBridge.handleVideoState(id, {
            ...videoState,
            error: 'Load failed',
            loadFailed: true,
        });
        expect(node.props._videoLoadError).toBe(true);
        scene.syncChildren([vnode('first.mp4')], () => {});
        syncVideos(core, state);
        expect(node.props._videoLoadError).toBe(true);
        inputBridge.handleVideoState(id, { ...videoState, readyState: 2, loadFailed: false });
        expect(node.props._videoLoadError).toBe(false);
        inputBridge.handleVideoState(id, {
            ...videoState,
            error: 'Load failed again',
            loadFailed: true,
        });
        scene.syncChildren([vnode('second.mp4')], () => {});
        syncVideos(core, state);
        expect(node.props._videoLoadError).not.toBe(true);
        expect(onError).toHaveBeenCalledTimes(3);
        inputBridge.destroy();
    });

    it('shows a main-thread load failure only after retry and clears it on a new source', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const scene = new SceneNode('root');
        const state = new EngineState();
        const onError = vi.fn();
        const core = { scene } as EngineCore;
        const vnode = (src: string) => ({
            type: 'video' as const,
            key: 'a',
            props: { src, onError },
            children: [],
        });
        scene.syncChildren([vnode('first.mp4')], () => {});
        syncVideos(core, state);
        const node = scene.children[0];
        video.dispatchEvent(new Event('error'));
        expect(node.props._videoLoadError).not.toBe(true);
        video.dispatchEvent(new Event('error'));
        expect(node.props._videoLoadError).toBe(true);
        expect(onError).toHaveBeenCalledOnce();
        scene.syncChildren([vnode('second.mp4')], () => {});
        syncVideos(core, state);
        expect(node.props._videoLoadError).not.toBe(true);
    });

    it('stops drawing and dirtying frames while the video is in picture-in-picture', () => {
        const video = new MockVideo();
        const cachedFrame = Object.assign(
            {},
            {
                width: 320,
                height: 180,
                getContext: () => ({ drawImage: vi.fn() }),
            },
        ) as unknown as HTMLCanvasElement;
        video.readyState = 2;
        video.videoWidth = 320;
        video.videoHeight = 180;
        video.paused = false;
        vi.stubGlobal('document', {
            createElement: (tag: string) => (tag === 'canvas' ? cachedFrame : video),
        });
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene } as EngineCore;
        scene.syncChildren(
            [{ type: 'video', key: 'a', props: { src: 'pip.mp4' }, children: [] }],
            () => {},
        );
        syncVideos(core, state);
        const node = scene.children[0];
        const context = {
            beginPath: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            drawImage: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
        };

        video.dispatchEvent(new Event('enterpictureinpicture'));
        expect(node.props._videoFrame).toBe(cachedFrame);
        scene.dirty = false;
        advanceVideos(core, state);
        drawVideo(context as unknown as CanvasRenderingContext2D, {
            src: 'pip.mp4',
            controls: true,
            _videoElement: node.props._videoElement as CanvasVideoState,
            _videoFrame: node.props._videoFrame as CanvasImageSource,
        });
        expect(scene.dirty).toBe(false);
        expect(context.drawImage).toHaveBeenCalledWith(
            cachedFrame,
            expect.any(Number),
            expect.any(Number),
            expect.any(Number),
            expect.any(Number),
        );
        expect(context.beginPath).toHaveBeenCalledTimes(1);

        video.dispatchEvent(new Event('leavepictureinpicture'));
        expect(scene.dirty).toBe(true);
        scene.dirty = false;
        advanceVideos(core, state);
        expect(scene.dirty).toBe(true);
    });

    it('does not overwrite playback controls while picture-in-picture is active', () => {
        const video = new MockVideo();
        video.paused = true;
        vi.stubGlobal('document', { createElement: () => video });
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene } as EngineCore;
        const onPausedChange = vi.fn();
        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'a',
                    props: { src: 'pip-playback.mp4', paused: true, onPausedChange },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        const node = scene.children[0];
        video.dispatchEvent(new Event('enterpictureinpicture'));

        video.paused = false;
        advanceVideos(core, state);
        expect(video.play).not.toHaveBeenCalled();
        expect(video.pause).not.toHaveBeenCalled();
        expect(node.props.paused).toBe(false);
        expect(onPausedChange).toHaveBeenLastCalledWith(false);

        video.paused = true;
        advanceVideos(core, state);
        expect(node.props.paused).toBe(true);
        expect(onPausedChange).toHaveBeenLastCalledWith(true);
    });

    it('tracks worker picture-in-picture state from the native video bridge', () => {
        vi.stubGlobal('document', undefined);
        const post = vi.fn();
        const inputBridge = new WorkerInputBridge(post);
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene, inputBridge } as unknown as EngineCore;
        scene.syncChildren(
            [{ type: 'video', key: 'a', props: { src: 'worker-pip.mp4' }, children: [] }],
            () => {},
        );
        syncVideos(core, state);
        const node = scene.children[0];
        const managed = state.videoElements.get(node);
        const id = String(node.props._workerVideoId);
        const baseState = {
            readyState: 2,
            seeking: false,
            videoWidth: 320,
            videoHeight: 180,
            currentTime: 1,
            duration: 10,
            paused: false,
            ended: false,
            muted: true,
            loop: false,
        };
        inputBridge.handleVideoState(id, { ...baseState, pictureInPicture: true });
        inputBridge.handleVideoState(id, {
            ...baseState,
            paused: true,
            pictureInPicture: true,
        });
        expect(managed?.pictureInPicture).toBe(true);
        expect(managed?.video.pictureInPicture).toBe(true);
        advanceVideos(core, state);
        expect(node.props.paused).toBe(true);
        expect(post).not.toHaveBeenCalledWith(
            expect.objectContaining({ method: 'video-command', command: 'pause' }),
        );
        inputBridge.handleVideoState(id, { ...baseState, pictureInPicture: false });
        expect(managed?.pictureInPicture).toBe(false);
        expect(managed?.video.pictureInPicture).toBe(false);
        advanceVideos(core, state);
        inputBridge.destroy();
    });

    it('advances cached nodes per frame and recycles trackers when syncVideos rebuilds the cache', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene } as EngineCore;
        subscribeCanvasVideo('advance.mp4', vi.fn(), vi.fn());

        scene.syncChildren(
            [
                { type: 'video', key: 'a', props: { src: 'advance.mp4' }, children: [] },
                { type: 'video', key: 'b', props: { src: 'advance.mp4' }, children: [] },
            ],
            () => {},
        );
        syncVideos(core, state);
        expect(state.videoNodes.length).toBe(2);

        scene.dirty = false;
        const hitRevision = scene.hitRevision;
        advanceVideos(core, state);
        // Both cached nodes got a tracker and the playing video dirtied the scene once.
        expect(state.videoFrames.size).toBe(2);
        expect(scene.dirty).toBe(true);
        expect(scene.hitRevision).toBe(hitRevision);

        // Removing a node and rebuilding the cache recycles its tracker at reconcile time.
        scene.syncChildren(
            [{ type: 'video', key: 'a', props: { src: 'advance.mp4' }, children: [] }],
            () => {},
        );
        syncVideos(core, state);
        expect(state.videoNodes.length).toBe(1);
        expect(state.videoFrames.size).toBe(1);

        scene.dirty = false;
        advanceVideos(core, state);
        expect(scene.dirty).toBe(true);

        scene.syncChildren([], () => {});
        syncVideos(core, state);
        releaseCanvasVideo('advance.mp4');
    });

    it('skips the loop entirely when no video nodes are cached', () => {
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene } as EngineCore;
        scene.syncChildren(
            [{ type: 'rect', key: null, props: { width: 10, height: 10 }, children: [] }],
            () => {},
        );
        syncVideos(core, state);
        scene.dirty = false;
        advanceVideos(core, state);
        expect(scene.dirty).toBe(false);
    });

    it('leaves hidden videos costless but keeps their tracker recycled on rebuild', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene } as EngineCore;
        subscribeCanvasVideo('hidden.mp4', vi.fn(), vi.fn());

        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'a',
                    props: { src: 'hidden.mp4', visible: false },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        scene.dirty = false;
        advanceVideos(core, state);
        expect(scene.dirty).toBe(false);

        releaseCanvasVideo('hidden.mp4');
    });
    it('applies playback control in the per-frame pass instead of the draw path', () => {
        const video = new MockVideo();
        video.paused = true;
        vi.stubGlobal('document', { createElement: () => video });
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene } as EngineCore;
        subscribeCanvasVideo('control.mp4', vi.fn(), vi.fn());

        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'a',
                    props: {
                        src: 'control.mp4',
                        autoplay: true,
                        loop: true,
                        currentTime: 5,
                    },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        expect(video.muted).toBe(true);

        // The draw path only paints: it must not resume playback or touch element state.
        drawVideo({} as CanvasRenderingContext2D, { src: 'control.mp4', autoplay: true });
        expect(video.play).not.toHaveBeenCalled();

        advanceVideos(core, state);
        expect(video.play).toHaveBeenCalledOnce();
        expect(video.muted).toBe(true);
        expect(video.loop).toBe(true);
        expect(video.currentTime).toBe(5);

        // An already-playing element is not resumed again on later passes.
        video.paused = false;
        advanceVideos(core, state);
        expect(video.play).toHaveBeenCalledOnce();

        releaseCanvasVideo('control.mp4');
    });

    it('pauses a playing element from the per-frame pass when the node declares paused', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene } as EngineCore;
        subscribeCanvasVideo('pausing.mp4', vi.fn(), vi.fn());

        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'a',
                    props: { src: 'pausing.mp4', paused: true },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        expect(video.muted).toBe(true);
        advanceVideos(core, state);
        expect(video.pause).toHaveBeenCalledOnce();
        expect(video.muted).toBe(true);

        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'a',
                    props: { src: 'pausing.mp4', paused: true, muted: false },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        advanceVideos(core, state);
        expect(video.muted).toBe(false);

        video.muted = true;
        syncVideos(core, state);
        advanceVideos(core, state);
        expect(video.muted).toBe(true);

        scene.syncChildren(
            [{ type: 'video', key: 'a', props: { src: 'pausing.mp4' }, children: [] }],
            () => {},
        );
        syncVideos(core, state);
        expect(video.muted).toBe(true);
        video.muted = false;
        syncVideos(core, state);
        advanceVideos(core, state);
        expect(video.muted).toBe(false);

        releaseCanvasVideo('pausing.mp4');
    });
    it('controls same-src nodes independently through dedicated elements', () => {
        const elements: MockVideo[] = [];
        vi.stubGlobal('document', {
            createElement: () => {
                const video = new MockVideo();
                elements.push(video);
                return video;
            },
        });
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene } as EngineCore;

        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'paused',
                    props: { src: 'dup.mp4', paused: true },
                    children: [],
                },
                {
                    type: 'video',
                    key: 'playing',
                    props: { src: 'dup.mp4', autoplay: true },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        // Each node got its own dedicated element, injected as the draw prop.
        expect(elements.length).toBe(2);
        expect(state.videoElements.size).toBe(2);
        expect(scene.children[0].props._videoElement).toBe(elements[0]);
        expect(scene.children[1].props._videoElement).toBe(elements[1]);

        // autoplay only resumes its own element; it must not wake the paused sibling.
        elements[1].paused = true;
        advanceVideos(core, state);
        expect(elements[0].pause).toHaveBeenCalledOnce();
        expect(elements[1].play).toHaveBeenCalledOnce();
        expect(elements[1].pause).not.toHaveBeenCalled();
        expect(elements[0].play).not.toHaveBeenCalled();

        // Removing the nodes releases both dedicated elements.
        scene.syncChildren([], () => {});
        syncVideos(core, state);
        expect(state.videoElements.size).toBe(0);
    });
});

describe('video loading', () => {
    it('releases a subscribed video after repeated draws', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const dispose = subscribeCanvasVideo('draw.mp4', vi.fn(), vi.fn());
        drawVideo({} as CanvasRenderingContext2D, { src: 'draw.mp4' });
        drawVideo({} as CanvasRenderingContext2D, { src: 'draw.mp4' });
        dispose();
        releaseCanvasVideo('draw.mp4');
        expect(peekCanvasVideo('draw.mp4')).toBeNull();
        expect(video.pause).toHaveBeenCalledOnce();
    });

    it('notifies current scene nodes when a shared video changes its visible holder', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const scene = new SceneNode('root');
        const state = new EngineState();
        const core = { scene } as EngineCore;
        const oldListener = vi.fn();
        const newListener = vi.fn();
        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'first',
                    props: { src: 'shared.mp4', onTimeUpdate: oldListener },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        scene.syncChildren(
            [
                {
                    type: 'video',
                    key: 'second',
                    props: { src: 'shared.mp4', onTimeUpdate: newListener },
                    children: [],
                },
            ],
            () => {},
        );
        syncVideos(core, state);
        video.dispatchEvent(new Event('timeupdate'));
        expect(oldListener).not.toHaveBeenCalled();
        expect(newListener).toHaveBeenCalledOnce();
        scene.syncChildren([], () => {});
        syncVideos(core, state);
        expect(peekCanvasVideo('shared.mp4')).toBeNull();
    });

    it('retries without CORS before reporting a load failure', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const onLoad = vi.fn();
        const dispose = subscribeCanvasVideo('video.mp4', onLoad, vi.fn());

        expect(video.crossOrigin).toBe('anonymous');
        video.dispatchEvent(new Event('error'));
        expect(video.crossOrigin).toBeNull();
        expect(video.load).toHaveBeenCalledTimes(1);
        expect(onLoad).not.toHaveBeenCalled();

        video.dispatchEvent(new Event('loadeddata'));
        expect(onLoad).toHaveBeenCalledWith(null);
        dispose();
        releaseCanvasVideo('video.mp4');
    });

    it('reports an error if both loading attempts fail', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const onLoad = vi.fn();
        const dispose = subscribeCanvasVideo('missing.mp4', onLoad, vi.fn());

        video.dispatchEvent(new Event('error'));
        video.dispatchEvent(new Event('error'));
        expect(video.load).toHaveBeenCalledTimes(1);
        expect(onLoad).toHaveBeenCalledOnce();
        expect(onLoad.mock.calls[0][0]).toBeInstanceOf(Error);

        dispose();
        releaseCanvasVideo('missing.mp4');
    });

    it('keeps CORS enabled when the first load succeeds', () => {
        const video = new MockVideo();
        vi.stubGlobal('document', { createElement: () => video });
        const onLoad = vi.fn();
        const dispose = subscribeCanvasVideo('cors.mp4', onLoad, vi.fn());

        video.dispatchEvent(new Event('loadeddata'));
        expect(video.crossOrigin).toBe('anonymous');
        expect(video.load).not.toHaveBeenCalled();
        expect(onLoad).toHaveBeenCalledWith(null);

        video.dispatchEvent(new Event('error'));
        expect(video.crossOrigin).toBe('anonymous');
        expect(video.load).not.toHaveBeenCalled();
        expect(onLoad.mock.calls[1][0]).toBeInstanceOf(Error);
        dispose();
        releaseCanvasVideo('cors.mp4');
    });
});
