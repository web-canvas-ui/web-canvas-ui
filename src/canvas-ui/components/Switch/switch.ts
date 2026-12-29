import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
import {
    canvasFont,
    glyphCenteredY,
    number,
    roundRectPath,
    string,
    themeColor,
} from '../draw-utils';
import { createComponent } from '../shared';
import { drawIcon, ICON_NAMES, type IconName } from '../Icon';

export interface SwitchProps extends TransformProps, FormControlProps {
    width?: number;
    height?: number;
    checked?: boolean;
    defaultChecked?: boolean;
    disabled?: boolean;
    onColor?: string;
    offColor?: string;
    thumbColor?: string;
    onText?: string;
    offText?: string;
    onIcon?: IconName;
    offIcon?: IconName;
    onChange?: (checked: boolean) => void;
}

export const Switch = createComponent<SwitchProps>('switch');
export const SWITCH_WIDTH = 44;
export const SWITCH_HEIGHT = 24;

export function validateSwitchText(onText: unknown, offText: unknown): void {
    if (onText !== undefined && typeof onText !== 'string')
        throw new TypeError('Switch onText must be a string.');
    if (offText !== undefined && typeof offText !== 'string')
        throw new TypeError('Switch offText must be a string.');
}

export function validateSwitchIcons(onIcon: unknown, offIcon: unknown): void {
    for (const [name, value] of [
        ['onIcon', onIcon],
        ['offIcon', offIcon],
    ] as const) {
        if (
            value !== undefined &&
            (typeof value !== 'string' || !(ICON_NAMES as readonly string[]).includes(value))
        )
            throw new TypeError(`Switch ${name} must be a built-in Icon name.`);
    }
}

export function switchTextBounds(width: number, height: number, checked: boolean) {
    return {
        x: checked ? 2 : height + 2,
        width: Math.max(0, width - height - 4),
        fontSize: Math.min(12, Math.max(0, height - 8)),
    };
}

export function switchIconSize(width: number, height: number): number {
    return Math.max(0, Math.min(14, width - 2, height - 4));
}

export function drawSwitch(context: CanvasRenderingContext2D, props: SwitchProps): void {
    validateSwitchText(props.onText, props.offText);
    validateSwitchIcons(props.onIcon, props.offIcon);
    const width = number(props.width, SWITCH_WIDTH);
    const height = number(props.height, SWITCH_HEIGHT);
    const radius = height / 2;
    const checked = Boolean(props.checked);
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    context.fillStyle = checked
        ? string(props.onColor, themeColor(context, '--canvas-ui-switch-on', '#1677ff'))
        : string(props.offColor, themeColor(context, '--canvas-ui-switch-off', '#d9d9d9'));
    context.fill();
    const text = checked ? props.onText : props.offText;
    const icon = checked ? props.onIcon : props.offIcon;
    const textBounds = switchTextBounds(width, height, checked);
    const iconSize = switchIconSize(textBounds.width, height);
    if (
        (icon && iconSize > 0) ||
        (!icon && text && textBounds.width > 0 && textBounds.fontSize > 0)
    ) {
        context.save();
        context.beginPath();
        context.rect(textBounds.x, 0, textBounds.width, height);
        context.clip();
        const color = checked
            ? themeColor(context, '--canvas-ui-button-color', '#fff')
            : themeColor(context, '--canvas-ui-text-color', '#333');
        if (icon) {
            context.translate(
                textBounds.x + (textBounds.width - iconSize) / 2,
                (height - iconSize) / 2,
            );
            drawIcon(context, { name: icon, size: iconSize, color, strokeWidth: 1.5 });
        } else if (text) {
            context.font = canvasFont(textBounds.fontSize);
            context.textBaseline = 'middle';
            context.textAlign = 'center';
            context.fillStyle = color;
            context.fillText(
                text,
                textBounds.x + textBounds.width / 2,
                glyphCenteredY(context, text, height / 2),
            );
        }
        context.restore();
    }
    context.beginPath();
    context.arc(checked ? width - radius : radius, radius, Math.max(1, radius - 3), 0, Math.PI * 2);
    context.fillStyle = string(
        props.thumbColor,
        themeColor(context, '--canvas-ui-switch-thumb', '#fff'),
    );
    context.fill();
}
