import type { TransformProps } from '../../types';
import { type MediaObjectFit } from '../draw-utils';
export interface ImageProps extends TransformProps {
    src: string;
    width: number;
    height: number;
    objectFit?: MediaObjectFit;
    onError?: (error: Error) => void;
    onClick?: () => void;
}
export declare const Image: import("../shared").MarkedComponent<ImageProps>;
export declare function drawImage(context: CanvasRenderingContext2D, props: ImageProps): void;
