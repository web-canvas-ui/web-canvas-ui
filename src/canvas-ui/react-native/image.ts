import type { MediaObjectFit } from '../components/draw-utils';

export function nativeImageBounds(
    width: number,
    height: number,
    sourceWidth: number,
    sourceHeight: number,
    fit: MediaObjectFit,
) {
    const scale =
        fit === 'fill'
            ? undefined
            : fit === 'none'
              ? 1
              : fit === 'cover'
                ? Math.max(width / sourceWidth, height / sourceHeight)
                : fit === 'scale-down'
                  ? Math.min(1, width / sourceWidth, height / sourceHeight)
                  : Math.min(width / sourceWidth, height / sourceHeight);
    const imageWidth = scale === undefined ? width : sourceWidth * scale;
    const imageHeight = scale === undefined ? height : sourceHeight * scale;
    return {
        left: (width - imageWidth) / 2,
        top: (height - imageHeight) / 2,
        width: imageWidth,
        height: imageHeight,
    };
}
