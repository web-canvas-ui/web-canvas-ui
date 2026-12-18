import { getMediaFitGeometry } from '../components/draw-utils';
import type { MediaObjectFit, MediaObjectPosition } from '../components/draw-utils';

export function nativeImageBounds(
    width: number,
    height: number,
    sourceWidth: number,
    sourceHeight: number,
    fit: MediaObjectFit,
    objectPosition?: MediaObjectPosition,
) {
    const geometry = getMediaFitGeometry(
        sourceWidth,
        sourceHeight,
        width,
        height,
        fit,
        objectPosition,
    );
    return {
        left: geometry.imageX,
        top: geometry.imageY,
        width: geometry.imageWidth,
        height: geometry.imageHeight,
    };
}
