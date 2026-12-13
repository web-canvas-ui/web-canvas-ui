import { describe, expect, it } from 'vitest';
import { validateNativeVideoProps } from '../react-native/video';

describe('React Native video props', () => {
    it('accepts shared playback, controls and callback props', () => {
        expect(() =>
            validateNativeVideoProps({
                src: 'clip.mp4',
                objectFit: 'scale-down',
                autoplay: true,
                muted: false,
                paused: true,
                currentTime: 3,
                controls: true,
                controlsOnHover: true,
                onTimeUpdate: () => {},
                onPausedChange: () => {},
                onSeek: () => {},
                onError: () => {},
            }),
        ).not.toThrow();
    });

    it.each([
        [{ src: '' }, 'src'],
        [{ src: 'clip.mp4', currentTime: NaN }, 'currentTime'],
        [{ src: 'clip.mp4', paused: 'false' }, 'paused'],
        [{ src: 'clip.mp4', objectFit: 'stretch' }, 'objectFit'],
        [{ src: 'clip.mp4', onSeek: true }, 'onSeek'],
    ])('reports invalid props %j', (props, field) => {
        expect(() => validateNativeVideoProps(props)).toThrow(field);
    });
});
