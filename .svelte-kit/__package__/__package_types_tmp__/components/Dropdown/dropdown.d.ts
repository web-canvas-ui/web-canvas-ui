import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
export interface DropdownOption {
    label: string;
    value: string;
    disabled?: boolean;
}
export interface DropdownProps extends TransformProps, FormControlProps {
    width?: number;
    height?: number;
    value?: string;
    defaultValue?: string;
    options: Array<string | DropdownOption>;
    placeholder?: string;
    searchable?: boolean;
    clearable?: boolean;
    maxVisibleOptions?: number;
    disabled?: boolean;
    fontSize?: number;
    color?: string;
    bgColor?: string;
    borderColor?: string;
    focusBorderColor?: string;
    borderRadius?: number;
    onChange?: (value: string) => void;
}
export declare const Dropdown: import("../shared").MarkedComponent<DropdownProps>;
/** Public props plus the engine-injected focus/open state consumed by the draw layer. */
export type DropdownDrawProps = DropdownProps & {
    focused?: boolean;
    open?: boolean;
    _activeOption?: number;
};
export declare function drawDropdown(context: CanvasRenderingContext2D, props: DropdownDrawProps): void;
export declare function drawDropdownOptions(context: CanvasRenderingContext2D, props: DropdownDrawProps): void;
