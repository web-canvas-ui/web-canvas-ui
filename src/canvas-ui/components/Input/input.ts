import type { TransformProps } from '../../types';
import type { FormControlProps } from '../Form/form';
import {
    canvasFont,
    DEFAULT_FONT_FAMILY,
    roundRectPath,
    number,
    string,
    themeColor,
    verticalScrollbarWidth,
} from '../draw-utils';
import { createComponent } from '../shared';
import { measureTextareaLayout, type TextareaLayoutSnapshot } from './textarea-layout';
import { inputClearBounds, textInputHeight } from './size';

export interface InputProps extends TransformProps, FormControlProps {
    width?: number;
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    fontSize?: number;
    fontFamily?: string;
    color?: string;
    bgColor?: string;
    borderColor?: string;
    focusBorderColor?: string;
    borderRadius?: number;
    padding?: number;
    disabled?: boolean;
    readOnly?: boolean;
    clearable?: boolean;
    maxLength?: number;
    type?: 'text' | 'password' | 'number' | 'email' | 'tel' | 'url' | 'search';
    onChange?: (value: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
}

export const Input = createComponent<InputProps>('input');

/** Public props plus the engine-injected caret/scroll state consumed by the draw layer. */
export type InputDrawProps = InputProps & {
    focused?: boolean;
    cursorPos?: number;
    _scrollLeft?: number;
    _nativeEmailCaret?: boolean;
    _nativeCaret?: boolean;
    _selectionActive?: boolean;
    _selectionEnd?: number;
    _scrollTop?: number;
    _scrollHeight?: number;
    _scrollClientWidth?: number;
    _textareaLayout?: TextareaLayoutSnapshot;
    _wordWrap?: boolean;
    _nativeText?: boolean;
    _transparentSurface?: boolean;
    rows?: number;
};

export function drawInput(
    context: CanvasRenderingContext2D,
    props: InputDrawProps,
    multiline = false,
): void {
    const width = number(props.width, 200);
    const height = textInputHeight(props, multiline);
    const radius = Math.max(0, Math.min(number(props.borderRadius, 4), width / 2, height / 2));
    const padding = number(props.padding, 8);
    const value = String(props.value ?? '');
    const placeholder = String(props.placeholder ?? '');
    const text = props.type === 'password' ? '•'.repeat(value.length) : value;
    const nativeCaret =
        props._nativeCaret ?? (!multiline && props.type === 'email' && props._nativeEmailCaret);

    context.beginPath();
    roundRectPath(context, 0, 0, width, height, radius);
    if (!props._transparentSurface) {
        context.fillStyle = string(
            props.bgColor,
            themeColor(context, '--canvas-ui-input-background', '#fff'),
        );
        context.fill();
    }
    context.strokeStyle = props.focused
        ? string(
              props.focusBorderColor,
              themeColor(context, '--canvas-ui-input-focus-border', '#1677ff'),
          )
        : string(props.borderColor, themeColor(context, '--canvas-ui-input-border', '#d9d9d9'));
    context.lineWidth = 1;
    context.stroke();

    context.save();
    context.beginPath();
    const showClear = !multiline && props.clearable && value && !props.disabled && !props.readOnly;
    const clearBounds = inputClearBounds(width);
    const rightInset = showClear ? width - clearBounds.x : padding;
    context.rect(
        multiline ? 0 : padding,
        0,
        multiline ? width : Math.max(0, width - padding - rightInset),
        height,
    );
    context.clip();
    const fontSize = number(props.fontSize, 14);
    context.font = canvasFont(fontSize, string(props.fontFamily, DEFAULT_FONT_FAMILY));
    context.textBaseline = 'alphabetic';
    context.fillStyle = value
        ? string(props.color, themeColor(context, '--canvas-ui-input-color', '#333'))
        : themeColor(context, '--canvas-ui-input-placeholder-color', '#999');
    const lineHeight = fontSize * 1.35;
    const fontMetrics = context.measureText('Mg');
    const fontAscent = fontMetrics.fontBoundingBoxAscent ?? fontSize * 0.8;
    const fontDescent = fontMetrics.fontBoundingBoxDescent ?? fontSize * 0.2;
    // Center the font box in the native control's line box before positioning its baseline.
    const lineBaseline = (lineHeight - fontAscent - fontDescent) / 2 + fontAscent;
    // The text being drawn is really the transparent DOM element's text, and that element wraps at
    // its own content width: as soon as the value overflows, its vertical scrollbar takes room away
    // from the text. Wrapping a few pixels wider here breaks the same paragraph at other words, and
    // the caret - resolved from a character index the element reported - then lands on a line the
    // reader never clicked. Prefer the element's reported clientWidth: it is the exact width the
    // browser laid the text out at, whatever scrollbar style the platform draws (classic, overlay,
    // fluent). The probe only serves environments where nothing has reported yet (tests, SSR).
    const reportedClientWidth = number(props._scrollClientWidth, 0);
    const gutter =
        multiline && reportedClientWidth > 0
            ? Math.max(0, width - reportedClientWidth)
            : multiline && number(props._scrollHeight, 0) > height
              ? verticalScrollbarWidth()
              : 0;
    const contentWidth = Math.max(1, width - padding * 2 - gutter);
    const cursorPosition = Math.max(
        0,
        Math.min(number(props.cursorPos, value.length), text.length),
    );
    const layoutText = text || placeholder;
    const snapshot = props._textareaLayout;
    const textareaLayout = multiline
        ? snapshot?.text === layoutText &&
          snapshot.font === context.font &&
          snapshot.width === contentWidth &&
          (nativeCaret || snapshot.cursor === cursorPosition)
            ? snapshot.layout
            : measureTextareaLayout(layoutText, context.font, contentWidth, cursorPosition)
        : null;
    const lines =
        multiline && !textareaLayout
            ? wrapTextarea(context, text || placeholder, contentWidth, Boolean(props._wordWrap))
            : [];
    const lineCount = textareaLayout?.lines.length ?? lines.length;
    const contentHeight = multiline
        ? Math.max(number(props._scrollHeight, 0), lineCount * lineHeight + padding * 2)
        : 0;
    let caretRow = 0;
    let caretX = 0;
    if (multiline && textareaLayout) {
        caretX = value ? textareaLayout.caret.x : 0;
    } else if (multiline) {
        const starts: number[] = [];
        let searchFrom = 0;
        for (const line of lines) {
            let start = text.indexOf(line, searchFrom);
            if (start < 0) start = searchFrom;
            if (starts.length > 0 && line === '' && text[start] === '\n') start += 1;
            starts.push(start);
            searchFrom = start + line.length;
        }
        for (let index = 1; index < starts.length; index++) {
            if (cursorPosition < starts[index]) break;
            caretRow = index;
        }
        caretX = context.measureText(text.slice(starts[caretRow] ?? 0, cursorPosition)).width;
    }
    const fallbackScrollTop =
        multiline && nativeCaret && props._scrollTop === undefined && props.focused
            ? Math.max(
                  0,
                  (textareaLayout
                      ? (value ? textareaLayout.lines[textareaLayout.caret.row].y : 0) + lineHeight
                      : (caretRow + 1) * lineHeight) +
                      padding * 2 -
                      height,
              )
            : 0;
    const scrollTop = multiline
        ? Math.max(0, Math.min(contentHeight - height, number(props._scrollTop, fallbackScrollTop)))
        : 0;
    if (
        multiline &&
        !props._nativeText &&
        props._selectionActive &&
        props._selectionEnd !== undefined
    ) {
        const selectionStart = Math.min(cursorPosition, props._selectionEnd);
        const selectionEnd = Math.max(cursorPosition, props._selectionEnd);
        let searchFrom = 0;
        const fallbackSelectionLines = lines.map((line, index) => {
            const found = text.indexOf(line, searchFrom);
            const start = found < 0 ? searchFrom : found;
            searchFrom = start + line.length;
            return {
                y: index * lineHeight,
                segments: line ? [{ text: line, x: 0, start }] : [],
            };
        });
        const selectionLines = textareaLayout?.lines ?? fallbackSelectionLines;
        context.fillStyle = 'rgba(22, 119, 255, 0.32)';
        for (const line of selectionLines) {
            for (const segment of line.segments) {
                const segmentEnd = segment.start + segment.text.length;
                const selectedStart = Math.max(selectionStart, segment.start);
                const selectedEnd = Math.min(selectionEnd, segmentEnd);
                if (selectedEnd <= selectedStart) continue;
                const prefix = segment.text.slice(0, selectedStart - segment.start);
                const selectedText = segment.text.slice(
                    selectedStart - segment.start,
                    selectedEnd - segment.start,
                );
                const x = padding + segment.x + context.measureText(prefix).width;
                const y = padding + line.y - scrollTop + (lineHeight - fontSize) / 2;
                context.fillRect(x, y, context.measureText(selectedText).width, fontSize);
            }
        }
        context.fillStyle = value
            ? string(props.color, themeColor(context, '--canvas-ui-input-color', '#333'))
            : themeColor(context, '--canvas-ui-input-placeholder-color', '#999');
    }
    if (multiline) {
        if (!props._nativeText && textareaLayout) {
            textareaLayout.lines.forEach((line) => {
                line.segments.forEach((segment) => {
                    context.fillText(
                        segment.text,
                        padding + segment.x,
                        padding + line.y + lineBaseline - scrollTop,
                    );
                });
            });
        } else if (!props._nativeText) {
            lines.forEach((line, index) => {
                context.fillText(
                    line,
                    padding,
                    padding + index * lineHeight + lineBaseline - scrollTop,
                );
            });
        }
        if (!props._nativeText && contentHeight > height + 4)
            drawTextareaScrollbar(context, width, height, contentHeight, scrollTop);
    } else if (!props._nativeText) {
        context.fillText(
            text || placeholder,
            padding - Math.max(0, number(props._scrollLeft, 0)),
            height / 2 + (fontAscent - fontDescent) / 2,
        );
    }

    if (
        props.focused &&
        !props.disabled &&
        !props.readOnly &&
        !props._nativeText &&
        !nativeCaret &&
        !props._selectionActive
    ) {
        let cursorWidth: number;
        let cursorY: number;
        if (multiline && textareaLayout) {
            cursorWidth = caretX;
            cursorY =
                padding +
                (value ? textareaLayout.lines[textareaLayout.caret.row].y : 0) -
                scrollTop;
        } else if (multiline) {
            cursorWidth = caretX;
            cursorY = padding + caretRow * lineHeight - scrollTop;
        } else {
            cursorWidth = context.measureText(text.slice(0, cursorPosition)).width;
            cursorY = (height - fontSize) / 2;
        }
        if (multiline) cursorY += (lineHeight - fontSize) / 2;
        context.fillStyle = string(
            props.color,
            themeColor(context, '--canvas-ui-input-color', '#333'),
        );
        if (!multiline || (cursorY + fontSize >= 0 && cursorY <= height)) {
            context.fillRect(
                padding + cursorWidth - (multiline ? 0 : Math.max(0, number(props._scrollLeft, 0))),
                cursorY,
                1,
                fontSize,
            );
        }
    }
    context.restore();
    if (showClear) {
        context.fillStyle = string(
            props.color,
            themeColor(context, '--canvas-ui-input-color', '#333'),
        );
        context.textBaseline = 'middle';
        context.textAlign = 'center';
        context.fillText('×', clearBounds.x + clearBounds.width / 2, height / 2);
    }
}

function wrapTextarea(
    context: CanvasRenderingContext2D,
    text: string,
    width: number,
    wordWrap = false,
): string[] {
    const lines: string[] = [];
    for (const paragraph of text.split('\n')) {
        let line = '';
        if (wordWrap) {
            const tokens =
                paragraph.match(
                    /[ \t]|[\u3400-\u9FFF\uF900-\uFAFF\u3040-\u30FF\uAC00-\uD7AF]|[^ \t\u3400-\u9FFF\uF900-\uFAFF\u3040-\u30FF\uAC00-\uD7AF]+/g,
                ) ?? [];
            for (const token of tokens) {
                if (token === ' ' || token === '\t') {
                    if (!line || context.measureText(line + token).width <= width) {
                        line += token;
                    } else {
                        // Keep trailing whitespace on the current line so the wrapped word starts at x = 0.
                        line += token;
                    }
                    continue;
                }
                if (line && context.measureText(line + token).width > width) {
                    lines.push(line);
                    line = '';
                }
                if (context.measureText(line + token).width <= width) {
                    line += token;
                    continue;
                }
                for (const character of token) {
                    if (line && context.measureText(line + character).width > width) {
                        lines.push(line);
                        line = '';
                    }
                    line += character;
                }
            }
            lines.push(line);
            continue;
        }
        for (const character of paragraph) {
            if (line && context.measureText(line + character).width > width) {
                lines.push(line);
                line = '';
            }
            line += character;
        }
        lines.push(line);
    }
    return lines;
}

function drawTextareaScrollbar(
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
    contentHeight: number,
    scrollTop: number,
): void {
    const trackWidth = 5;
    const thumbHeight = Math.min(height, Math.max(16, (height * height) / contentHeight));
    const maxScroll = contentHeight - height;
    const thumbY = maxScroll > 0 ? ((height - thumbHeight) * scrollTop) / maxScroll : 0;
    context.fillStyle = 'rgba(0, 0, 0, 0.08)';
    context.fillRect(width - trackWidth, 0, trackWidth, height);
    context.fillStyle = 'rgba(0, 0, 0, 0.35)';
    context.beginPath();
    roundRectPath(context, width - trackWidth + 1, thumbY, trackWidth - 2, thumbHeight, 2);
    context.fill();
}
