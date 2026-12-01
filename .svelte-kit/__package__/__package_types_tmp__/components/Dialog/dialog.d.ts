import type { TransformProps } from '../../types';
export interface DialogProps extends TransformProps {
    open: boolean;
    width?: number;
    height?: number;
    title?: string;
    confirmText?: string;
    cancelText?: string;
    closeOnBackdrop?: boolean;
    children?: unknown;
    onConfirm?: () => void;
    onCancel?: () => void;
}
export declare const Dialog: import("../shared").MarkedComponent<DialogProps>;
/** Public props plus the engine-injected viewport size consumed by the draw layer. */
export type DialogDrawProps = DialogProps & {
    _viewportWidth?: number;
    _viewportHeight?: number;
};
export declare function drawDialog(context: CanvasRenderingContext2D, props: DialogDrawProps): void;
