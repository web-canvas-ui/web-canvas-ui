import type { TransformProps } from '../../types';
import { createComponent } from '../shared';
import { getCanvasImage } from '../../image-assets';
import { drawFitMedia, number, type MediaObjectFit, type MediaObjectPosition } from '../draw-utils';

export interface ImageProps extends TransformProps {
    src: string;
    width: number;
    height: number;
    objectFit?: MediaObjectFit;
    objectPosition?: MediaObjectPosition;
    onError?: (error: Error) => void;
    onClick?: () => void;
}

export const Image = createComponent<ImageProps>('image');

export function drawImage(context: CanvasRenderingContext2D, props: ImageProps): void {
    const src = props.src;
    if (typeof src !== 'string' || !src) return;
    const image = getCanvasImage(src, context);
    if (!image) return;
    const sourceWidth = mediaDimension(image, 'naturalWidth');
    const sourceHeight = mediaDimension(image, 'naturalHeight');
    const width = number(props.width, sourceWidth);
    const height = number(props.height, sourceHeight);
    context.save();
    drawFitMedia(
        context,
        image,
        sourceWidth,
        sourceHeight,
        width,
        height,
        props.objectFit ?? 'contain',
        props.objectPosition,
    );
    context.restore();
}

function mediaDimension(
    image: CanvasImageSource,
    natural: 'naturalWidth' | 'naturalHeight',
): number {
    if (natural in image) return number(Reflect.get(image, natural), 0);
    const dimension = natural === 'naturalWidth' ? 'width' : 'height';
    return number(Reflect.get(image, dimension), 0);
}
