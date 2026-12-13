import type { VideoProps } from '../components/Video/video';

export function validateNativeVideoProps(
    props: Record<string, unknown>,
): asserts props is Record<string, unknown> & VideoProps {
    if (typeof props.src !== 'string' || !props.src.trim())
        throw new TypeError('React Native Video requires a non-empty src.');
    for (const key of ['x', 'y', 'width', 'height', 'currentTime'] as const) {
        const value = props[key];
        if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value)))
            throw new TypeError(`React Native Video ${key} must be a finite number.`);
    }
    for (const key of [
        'autoplay',
        'loop',
        'muted',
        'paused',
        'controls',
        'controlsOnHover',
        'visible',
    ] as const) {
        if (props[key] !== undefined && typeof props[key] !== 'boolean')
            throw new TypeError(`React Native Video ${key} must be a boolean.`);
    }
    for (const key of ['controlsBarColor', 'controlsColor', 'controlsTrackColor'] as const) {
        if (props[key] !== undefined && typeof props[key] !== 'string')
            throw new TypeError(`React Native Video ${key} must be a string.`);
    }
    for (const key of ['onError', 'onTimeUpdate', 'onPausedChange', 'onSeek'] as const) {
        if (props[key] !== undefined && typeof props[key] !== 'function')
            throw new TypeError(`React Native Video ${key} must be a function.`);
    }
    if (
        props.objectFit !== undefined &&
        !['contain', 'cover', 'fill', 'none', 'scale-down'].includes(String(props.objectFit))
    )
        throw new TypeError('React Native Video objectFit is invalid.');
}
