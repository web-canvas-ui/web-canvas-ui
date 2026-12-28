import type { TransformProps } from '../../types';
import {
    TEXT_LINE_HEIGHT,
    canvasFont,
    glyphCenteredY,
    measureLines,
    measureTextWidth,
    number,
    string,
    themeColor,
    DEFAULT_FONT_FAMILY,
    type TextMeasurer,
} from '../draw-utils';
import { createComponent } from '../shared';

export interface TextProps extends TransformProps {
    text?: string;
    children?: never;
    fontSize?: number;
    /** Wrap width. Falls back to the box the parent container hands down when unset. */
    width?: number;
    /** Maximum text height, used to determine the line limit when maxLines is not set. */
    height?: number;
    /**
     * Maximum number of wrapped lines; the last one is cut with an ellipsis. Falls back to the number
     * of lines that fit the container's box, and to "no limit" when neither is declared.
     */
    maxLines?: number;
    fontFamily?: string;
    fontWeight?: 'normal' | 'bold';
    color?: string;
    textDecoration?:
        | 'none'
        | 'underline'
        | 'line-through'
        | 'overline'
        | 'underline line-through'
        | 'underline overline'
        | 'line-through overline'
        | 'underline overline line-through';
    baseline?: CanvasTextBaseline;
    textAlign?: CanvasTextAlign;
    onClick?: () => void;
}

export interface TextBox {
    lines: string[];
    width: number;
    height: number;
}

/** Public props plus the content box a parent container hands down to this node. */
export type TextDrawProps = TextProps & {
    _availableWidth?: number;
    _availableHeight?: number;
    _formErrorText?: boolean;
    _tableBodyCell?: boolean;
    _counterValue?: boolean;
};

const DEFAULT_FONT_SIZE = 16;

export const Text = createComponent<TextProps>('text');

function textFont(props: TextDrawProps, fontSize: number): string {
    return canvasFont(
        fontSize,
        string(props.fontFamily, DEFAULT_FONT_FAMILY),
        props.fontWeight === 'bold' ? 'bold' : undefined,
    );
}

/**
 * Whole lines that fit `height`, floored so a half-visible last line is never painted. Returns 0 when
 * no height is known, which {@link measureLines} reads as "no limit".
 */
function lineBudget(height: number, fontSize: number): number {
    if (!(height > 0)) return 0;
    return Math.max(1, Math.floor(height / (fontSize * TEXT_LINE_HEIGHT)));
}

/**
 * Resolves `props` into the lines it renders and the box they occupy. {@link drawText} paints these
 * lines and the layout pass sizes the node from the same result, so a Text node's reported height can
 * never disagree with the glyphs it actually draws.
 *
 * A box handed down by the container is the fallback, not the override: declaring `width` or
 * `maxLines` keeps the author in charge, so a node can stay narrower than its cell on purpose.
 */
export function measureTextBox(props: TextDrawProps): TextBox {
    const fontSize = number(props.fontSize, DEFAULT_FONT_SIZE);
    const font = textFont(props, fontSize);
    const measure: TextMeasurer = (text: string) => measureTextWidth(text, font);
    const text = String(props.text ?? '');
    const width = number(props.width, number(props._availableWidth, 0));
    const maxLines = number(
        props.maxLines,
        lineBudget(number(props.height, number(props._availableHeight, 0)), fontSize),
    );
    const lines = measureLines(measure, text, width, maxLines);
    return {
        lines,
        width: width > 0 ? width : measure(text),
        height: lines.length * fontSize * TEXT_LINE_HEIGHT,
    };
}

export function drawText(context: CanvasRenderingContext2D, props: TextDrawProps): void {
    const fontSize = number(props.fontSize, DEFAULT_FONT_SIZE);
    context.font = textFont(props, fontSize);
    context.textBaseline = props._counterValue ? 'alphabetic' : (props.baseline ?? 'top');
    const textAlign =
        props.textAlign === 'center' || props.textAlign === 'right' ? props.textAlign : 'left';
    context.textAlign = textAlign;
    context.fillStyle = string(
        props.color,
        props._formErrorText
            ? themeColor(context, '--canvas-ui-form-error-color', '#d93025')
            : themeColor(context, '--canvas-ui-text-color', '#333'),
    );
    const box = measureTextBox(props);
    const anchorX = textAlign === 'center' ? box.width / 2 : textAlign === 'right' ? box.width : 0;
    box.lines.forEach((line, index) => {
        const lineY = index * fontSize * TEXT_LINE_HEIGHT;
        const textY = props._counterValue
            ? glyphCenteredY(context, line, lineY + number(props.height, box.height) / 2, lineY)
            : props._tableBodyCell
              ? glyphCenteredY(context, line, lineY + (fontSize * TEXT_LINE_HEIGHT) / 2, lineY)
              : lineY;
        context.fillText(line, anchorX, textY);
    });
    const decorations = new Set(props.textDecoration?.split(' '));
    if (
        decorations.has('underline') ||
        decorations.has('line-through') ||
        decorations.has('overline')
    ) {
        context.strokeStyle = context.fillStyle;
        context.lineWidth = Math.max(1, fontSize / 16);
        context.beginPath();
        box.lines.forEach((line, index) => {
            const lineWidth = context.measureText(line).width;
            const lineX =
                textAlign === 'center'
                    ? anchorX - lineWidth / 2
                    : textAlign === 'right'
                      ? anchorX - lineWidth
                      : 0;
            const lineY = index * fontSize * TEXT_LINE_HEIGHT;
            if (decorations.has('overline')) {
                context.moveTo(lineX, lineY + fontSize * 0.08);
                context.lineTo(lineX + lineWidth, lineY + fontSize * 0.08);
            }
            if (decorations.has('underline')) {
                const underlineY = lineY + fontSize * 0.9;
                context.moveTo(lineX, underlineY);
                context.lineTo(lineX + lineWidth, underlineY);
            }
            if (decorations.has('line-through')) {
                const strikeY = lineY + fontSize * 0.52;
                context.moveTo(lineX, strikeY);
                context.lineTo(lineX + lineWidth, strikeY);
            }
        });
        context.stroke();
    }
    context.textAlign = 'left';
}
