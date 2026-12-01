import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
export interface SwitchProps extends TransformProps, FormControlProps {
    checked?: boolean;
    defaultChecked?: boolean;
    disabled?: boolean;
    width?: number;
    height?: number;
    onColor?: string;
    offColor?: string;
    thumbColor?: string;
    onChange?: (checked: boolean) => void;
}
export declare const Switch: import("../shared").MarkedComponent<SwitchProps>;
export declare function drawSwitch(context: CanvasRenderingContext2D, props: SwitchProps): void;
