import type { TransformProps } from '../../types';
import { createComponent } from '../shared';
import { acquireCanvasVideoElement, peekCanvasVideo } from '../../video-assets';
import { drawFitMedia, number, type MediaObjectFit } from '../draw-utils';

export interface VideoProps extends TransformProps {
    src: string;
    width?: number;
    height?: number;
    objectFit?: MediaObjectFit;
    /** Start playback as soon as the frame draws; browsers still require `muted` for autoplay. */
    autoplay?: boolean;
    loop?: boolean;
    muted?: boolean;
    /** Declarative play/pause: `paused: false` plays, `paused: true` pauses, omitted leaves control to `autoplay`. */
    paused?: boolean;
    /** Seek target in seconds; set once (e.g. in `onTimeUpdate`) to jump, not every frame. */
    currentTime?: number;
    onError?: (error: Error) => void;
    onTimeUpdate?: (currentTime: number, duration: number) => void;
}

export const Video = createComponent<VideoProps>('video');

// The engine's single rAF loop drives rendering; `advanceVideos` keeps the scene dirty while any
// video is playing, and this draw only has to paint the pooled element's current frame at 0,0
// (the renderer already applied x/y/rotation/scale for the node).
export function drawVideo(context: CanvasRenderingContext2D, props: VideoProps): void {
    const src = props.src;
    if (typeof src !== 'string' || !src) return;
    const video = peekCanvasVideo(src) ?? acquireCanvasVideoElement(src);
    if (typeof props.muted === 'boolean') video.muted = props.muted;
    if (typeof props.loop === 'boolean') video.loop = props.loop;
    if (typeof props.currentTime === 'number' && Number.isFinite(props.currentTime)) {
        // Only seek on an actual change, otherwise the per-frame seek would fight playback.
        const target = Math.max(0, props.currentTime);
        if (Math.abs(video.currentTime - target) > 1e-4) video.currentTime = target;
    }
    if (props.paused === false || (props.autoplay && props.paused !== true)) {
        // `play()` rejects under autoplay policies or before user gesture; a rejection just
        // means the video stays paused and its first frame still paints below.
        void video.play().catch(() => undefined);
    } else if (props.paused === true && !video.paused) {
        video.pause();
    }
    // `videoWidth` is 0 until metadata arrives; painting then would throw IndexSizeError.
    if (video.readyState < 2 || video.videoWidth === 0) return;
    const width = number(props.width, video.videoWidth);
    const height = number(props.height, video.videoHeight);
    context.save();
    drawFitMedia(
        context,
        video,
        video.videoWidth,
        video.videoHeight,
        width,
        height,
        props.objectFit ?? 'contain',
    );
    context.restore();
}
