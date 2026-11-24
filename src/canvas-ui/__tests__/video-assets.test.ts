import { afterEach, describe, expect, it, vi } from 'vitest';
import { peekCanvasVideo, releaseCanvasVideo, subscribeCanvasVideo } from '../video-assets';
import { drawVideo } from '../components/Video';
import { SceneNode } from '../scene';
import { syncVideos } from '../engine/videos';
import { EngineState } from '../engine/state';
import type { EngineCore } from '../engine/state';

class MockVideo extends EventTarget {
    preload = '';
    playsInline = false;
    crossOrigin: string | null = null;
    src = '';
    readyState = 0;
    currentTime = 0;
    duration = 0;
    load = vi.fn();
    pause = vi.fn();

    removeAttribute(name: string): void {
        if (name === 'crossorigin') this.crossOrigin = null;
        if (name === 'src') this.src = '';
    }
}

afterEach(() => {
    vi.unstubAllGlobals();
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
