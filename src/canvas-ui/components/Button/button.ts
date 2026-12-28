import type { TransformProps } from '../../types';
import {
    canvasFont,
    roundRectPath,
    fitText,
    glyphCenteredY,
    number,
    string,
    themeColor,
} from '../draw-utils';
import { createComponent } from '../shared';

export interface ButtonProps extends TransformProps {
    children?: string | number;
    text?: string;
    width?: number;
    height?: number;
    disabled?: boolean;
    /** Submit or reset the nearest Form. */
    formAction?: 'submit' | 'reset';
    backgroundColor?: string;
    fontColor?: string;
    borderColor?: string;
    borderRadius?: number;
    fontSize?: number;
    onClick?: () => void;
}

export const Button = createComponent<ButtonProps>('button');

/** Public props plus the engine-injected press state consumed by the draw layer. */
export type ButtonDrawProps = ButtonProps & {
    pressed?: boolean;
    _paginationButton?: boolean;
    _paginationSelected?: boolean;
    _counterButton?: boolean;
};

export function drawButton(context: CanvasRenderingContext2D, props: ButtonDrawProps): void {
    const width = number(props.width, 120);
    const height = number(props.height, 40);
    const radius = number(props.borderRadius, 6);
    const pagination = props._paginationButton === true;
    const selected = pagination && props._paginationSelected === true;
    const counterButton = props._counterButton === true;
    const backgroundToken = counterButton
        ? '--canvas-ui-counter-button-background'
        : '--canvas-ui-button-background';
    const colorToken = counterButton
        ? '--canvas-ui-counter-button-color'
        : '--canvas-ui-button-color';
    const pressedBackgroundToken = counterButton
        ? '--canvas-ui-counter-button-pressed-background'
        : '--canvas-ui-button-pressed-background';
    const backgroundFallback = themeColor(context, '--canvas-ui-button-background', '#1677ff');
    const colorFallback = themeColor(context, '--canvas-ui-button-color', '#fff');
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    context.fillStyle = pagination
        ? selected
            ? themeColor(context, '--canvas-ui-button-background', '#1677ff')
            : themeColor(context, '--canvas-ui-dropdown-background', '#fff')
        : props.pressed
          ? themeColor(
                context,
                pressedBackgroundToken,
                themeColor(context, '--canvas-ui-button-pressed-background', '#0958d9'),
            )
          : string(props.backgroundColor, themeColor(context, backgroundToken, backgroundFallback));
    context.fill();
    if ((pagination && !selected) || props.borderColor) {
        context.strokeStyle = pagination
            ? themeColor(
                  context,
                  props.pressed
                      ? '--canvas-ui-dropdown-focus-border'
                      : '--canvas-ui-dropdown-border',
                  props.pressed ? '#1677ff' : '#d9d9d9',
              )
            : string(
                  props.borderColor,
                  themeColor(context, '--canvas-ui-button-border', '#1677ff'),
              );
        context.stroke();
    }
    context.font = canvasFont(number(props.fontSize, 15));
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.fillStyle = pagination
        ? selected
            ? themeColor(context, '--canvas-ui-button-color', '#fff')
            : themeColor(context, '--canvas-ui-text-color', '#333')
        : string(props.fontColor, themeColor(context, colorToken, colorFallback));
    const text = fitText(context, String(props.text ?? ''), Math.max(0, width - 16));
    const textY = glyphCenteredY(context, text, height / 2);
    context.fillText(text, width / 2, textY);
    context.textAlign = 'left';
}
