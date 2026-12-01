import { type ChoiceGroupProps } from '../ChoiceGroup';
export interface CheckboxProps extends ChoiceGroupProps {
    value?: string[];
    defaultValue?: string[];
    onChange?: (value: string[]) => void;
}
export declare const Checkbox: import("../shared").MarkedComponent<CheckboxProps>;
export declare function drawCheckbox(context: CanvasRenderingContext2D, props: CheckboxProps): void;
