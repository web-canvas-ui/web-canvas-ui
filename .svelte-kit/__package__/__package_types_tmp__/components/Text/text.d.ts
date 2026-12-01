import type { TransformProps } from '../../types';
export interface TextProps extends TransformProps {
    text?: string;
    children?: never;
    fontSize?: number;
    /** Wrap width. Falls back to the box the parent container hands down when unset. */
    width?: number;
    /**
     * Maximum number of wrapped lines; the last one is cut with an ellipsis. Falls back to the number
     * of lines that fit the container's box, and to "no limit" when neither is declared.
     */
    maxLines?: number;
    fontFamily?: string;
    color?: string;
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
};
export declare const Text: import("../shared").MarkedComponent<TextProps>;
/**
 * Resolves `props` into the lines it renders and the box they occupy. {@link drawText} paints these
 * lines and the layout pass sizes the node from the same result, so a Text node's reported height can
 * never disagree with the glyphs it actually draws.
 *
 * A box handed down by the container is the fallback, not the override: declaring `width` or
 * `maxLines` keeps the author in charge, so a node can stay narrower than its cell on purpose.
 */
export declare function measureTextBox(props: TextDrawProps): TextBox;
export declare function drawText(context: CanvasRenderingContext2D, props: TextDrawProps): void;
