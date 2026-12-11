import type { InputProps, InputDrawProps } from '../Input';
import { drawInput, textInputHeight } from '../Input';
import { roundRectPath, number, string, themeColor } from '../draw-utils';
import { createComponent } from '../shared';

export interface InputNumberProps extends Omit<
    InputProps,
    'value' | 'defaultValue' | 'onChange' | 'type' | 'clearable' | 'maxLength'
> {
    value?: number | null;
    defaultValue?: number | null;
    min?: number;
    max?: number;
    step?: number;
    onChange?: (value: number | null) => void;
}

export const InputNumber = createComponent<InputNumberProps>('inputNumber');
export const NUMBER_BUTTON_WIDTH = 24;

export type InputNumberDrawProps = Omit<InputNumberProps, 'value' | 'defaultValue' | 'onChange'> &
    Omit<InputDrawProps, 'value' | 'defaultValue' | 'onChange'> & {
        value?: string;
        _numberValue?: number | null;
    };

export function drawInputNumber(
    context: CanvasRenderingContext2D,
    props: InputNumberDrawProps,
): void {
    const width = number(props.width, 200);
    const height = textInputHeight(props, false);
    const buttonWidth = Math.min(NUMBER_BUTTON_WIDTH, width);
    context.save();
    context.beginPath();
    roundRectPath(
        context,
        0,
        0,
        width,
        height,
        Math.max(0, Math.min(number(props.borderRadius, 4), width / 2, height / 2)),
    );
    context.clip();
    context.fillStyle = string(
        props.bgColor,
        themeColor(context, '--canvas-ui-input-background', '#fff'),
    );
    context.fillRect(width - buttonWidth, 0, buttonWidth, height);
    context.restore();
    context.save();
    context.beginPath();
    context.rect(0, 0, Math.max(0, width - buttonWidth), height);
    context.clip();
    drawInput(context, props);
    context.restore();

    context.beginPath();
    roundRectPath(
        context,
        0,
        0,
        width,
        height,
        Math.max(0, Math.min(number(props.borderRadius, 4), width / 2, height / 2)),
    );
    context.strokeStyle = props.focused
        ? string(
              props.focusBorderColor,
              themeColor(context, '--canvas-ui-input-focus-border', '#1677ff'),
          )
        : string(props.borderColor, themeColor(context, '--canvas-ui-input-border', '#d9d9d9'));
    context.lineWidth = 1;
    context.stroke();
    context.beginPath();
    context.moveTo(width - buttonWidth, 0);
    context.lineTo(width - buttonWidth, height);
    context.moveTo(width - buttonWidth, height / 2);
    context.lineTo(width, height / 2);
    context.stroke();
    const center = width - buttonWidth / 2;
    for (const [direction, y] of [
        [1, height / 4],
        [-1, (height * 3) / 4],
    ] as const) {
        const blocked =
            props.disabled ||
            props.readOnly ||
            (props._numberValue != null &&
                (direction === 1
                    ? props.max !== undefined && props._numberValue >= props.max
                    : props.min !== undefined && props._numberValue <= props.min));
        context.beginPath();
        context.moveTo(center - 4, y + direction * 2);
        context.lineTo(center, y - direction * 2);
        context.lineTo(center + 4, y + direction * 2);
        context.strokeStyle = blocked
            ? themeColor(context, '--canvas-ui-input-placeholder-color', '#999')
            : string(props.color, themeColor(context, '--canvas-ui-input-color', '#333'));
        context.stroke();
    }
}
