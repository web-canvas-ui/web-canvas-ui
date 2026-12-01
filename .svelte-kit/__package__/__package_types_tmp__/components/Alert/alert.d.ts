import type { SceneNode } from '../../scene';
import type { TransformProps } from '../../types';
export type AlertType = 'info' | 'success' | 'warning' | 'error';
export interface AlertProps extends TransformProps {
    title: string;
    description?: string;
    type?: AlertType;
    width?: number;
    height?: number;
    closable?: boolean;
    closeLabel?: string;
    onClose?: () => void;
}
export declare const Alert: import("../shared").MarkedComponent<AlertProps>;
export declare function alertSize(props: {
    width?: unknown;
    height?: unknown;
    description?: unknown;
}): {
    width: number;
    height: number;
};
export declare function alertCloseBounds(props: {
    width?: unknown;
    height?: unknown;
    description?: unknown;
}): {
    x: number;
    y: number;
    width: number;
    height: number;
};
export declare function closeAlert(node: SceneNode, closedAlerts: Set<string>, refresh: () => void): void;
export declare function drawAlert(context: CanvasRenderingContext2D, props: AlertProps): void;
