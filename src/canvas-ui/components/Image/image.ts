import type { TransformProps } from '../../types';
import { createComponent } from '../shared';
import { getCanvasImage } from '../../image-assets';
import { drawFitMedia, number, type MediaObjectFit } from '../draw-utils';

export interface ImageProps extends TransformProps {
    src: string;
    width: number;
    height: number;
    objectFit?: MediaObjectFit;
    onError?: (error: Error) => void;
    onClick?: () => void;
}

export const Image = createComponent<ImageProps>('image');

export function drawImage(context: CanvasRenderingContext2D, props: ImageProps): void {
    const src = props.src;
    if (typeof src !== 'string' || !src) return;
    const image = getCanvasImage(src);
    if (!image) return;
    const width = number(props.width, image.naturalWidth);
    const height = number(props.height, image.naturalHeight);
    context.save();
    drawFitMedia(
        context,
        image,
        image.naturalWidth,
        image.naturalHeight,
        width,
        height,
        props.objectFit ?? 'contain',
    );
    context.restore();
}
