import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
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
import { dropdownMetrics, normalizeDropdownOptions } from './logic';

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

export const Dropdown = createComponent<DropdownProps>('dropdown');

/** Public props plus the engine-injected focus/open state consumed by the draw layer. */
export type DropdownDrawProps = DropdownProps & {
    focused?: boolean;
    open?: boolean;
    _activeOption?: number;
    _hoverOption?: number;
};

export function drawDropdown(context: CanvasRenderingContext2D, props: DropdownDrawProps): void {
    const width = number(props.width, 200);
    const height = number(props.height, 36);
    const options = normalizeDropdownOptions(props.options);
    const selected = options.find((option) => option.value === String(props.value ?? ''));
    drawControlBox(
        context,
        width,
        height,
        number(props.borderRadius, 4),
        props,
        Boolean(props.focused || props.open),
    );
    context.font = canvasFont(number(props.fontSize, 14));
    context.textBaseline = 'middle';
    context.fillStyle = selected
        ? string(props.color, themeColor(context, '--canvas-ui-dropdown-color', '#333'))
        : themeColor(context, '--canvas-ui-dropdown-placeholder-color', '#999');
    const text = fitText(
        context,
        selected?.label ?? string(props.placeholder, 'Select...'),
        Math.max(0, width - (props.clearable && props.value ? 56 : 34)),
    );
    const textY = glyphCenteredY(context, text, height / 2);
    context.fillText(text, 8, textY);
    context.fillStyle = string(
        props.color,
        themeColor(context, '--canvas-ui-dropdown-color', '#555'),
    );
    context.beginPath();
    context.moveTo(width - 18, height / 2 - 3);
    context.lineTo(width - 12, height / 2 + 3);
    context.lineTo(width - 6, height / 2 - 3);
    context.stroke();
    if (props.clearable && props.value) {
        context.fillText('×', width - 38, glyphCenteredY(context, '×', height / 2));
    }
}

export function drawDropdownOptions(
    context: CanvasRenderingContext2D,
    props: DropdownDrawProps,
): void {
    const width = number(props.width, 200);
    const height = number(props.height, 36);
    context.font = canvasFont(number(props.fontSize, 14));
    context.textBaseline = 'middle';
    const metrics = dropdownMetrics(props);
    const top = height + metrics.search;
    context.save();
    context.beginPath();
    context.rect(0, top, width, metrics.listHeight);
    context.clip();
    if (!metrics.options.length && props.searchable) {
        context.fillStyle = themeColor(context, '--canvas-ui-dropdown-option-background', '#fff');
        context.fillRect(0, top, width, metrics.listHeight);
        context.fillStyle = themeColor(context, '--canvas-ui-dropdown-placeholder-color', '#999');
        context.fillText('No results', 8, glyphCenteredY(context, 'No results', top + height / 2));
    }
    const start = Math.floor(metrics.scroll / height);
    const end = Math.min(
        metrics.options.length,
        Math.ceil((metrics.scroll + metrics.listHeight) / height),
    );
    const highlightedOption =
        props._hoverOption !== undefined && props._hoverOption >= 0
            ? props._hoverOption
            : props._activeOption;
    const selectedOption = metrics.options.findIndex(
        (option) => option.value === String(props.value ?? ''),
    );
    metrics.options.slice(start, end).forEach((option, offset) => {
        const index = start + offset;
        const y = top + height * index - metrics.scroll;
        context.fillStyle = themeColor(context, '--canvas-ui-dropdown-option-background', '#fff');
        context.fillRect(0, y, width, height);
        if (index === selectedOption || index === highlightedOption) {
            context.fillStyle = 'rgba(22, 119, 255, 0.1)';
            context.fillRect(0, y, width, height);
        }
        context.fillStyle = option.disabled
            ? themeColor(context, '--canvas-ui-dropdown-disabled-color', '#aaa')
            : string(props.color, themeColor(context, '--canvas-ui-dropdown-color', '#333'));
        const text = fitText(context, option.label, Math.max(0, width - 16));
        const center = y + height / 2;
        const textY = glyphCenteredY(context, text, center);
        context.fillText(text, 8, textY);
    });
    if (metrics.maxScroll > 0) {
        const thumbHeight = Math.min(
            metrics.listHeight,
            Math.max(
                16,
                (metrics.listHeight * metrics.listHeight) / (metrics.options.length * height),
            ),
        );
        context.fillStyle = 'rgba(0, 0, 0, 0.35)';
        context.fillRect(
            width - 5,
            top + ((metrics.listHeight - thumbHeight) * metrics.scroll) / metrics.maxScroll,
            4,
            thumbHeight,
        );
    }
    context.restore();
    if (metrics.popupHeight > 0) {
        context.strokeStyle = themeColor(context, '--canvas-ui-dropdown-option-border', '#e3e7ed');
        context.strokeRect(0.5, height + 0.5, width - 1, metrics.popupHeight - 1);
    }
}

function drawControlBox(
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
    radius: number,
    props: DropdownProps,
    focused: boolean,
): void {
    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    context.fillStyle = string(
        props.bgColor,
        themeColor(context, '--canvas-ui-dropdown-background', '#fff'),
    );
    context.fill();
    context.strokeStyle = focused
        ? string(
              props.focusBorderColor,
              themeColor(context, '--canvas-ui-dropdown-focus-border', '#1677ff'),
          )
        : string(props.borderColor, themeColor(context, '--canvas-ui-dropdown-border', '#d9d9d9'));
    context.stroke();
}
