import { type ChoiceGroupProps } from '../ChoiceGroup';
export interface RadioProps extends ChoiceGroupProps {
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
}
export declare const Radio: import("../shared").MarkedComponent<RadioProps>;
export declare function drawRadio(context: CanvasRenderingContext2D, props: RadioProps): void;
