interface TextareaSegment {
    text: string;
    x: number;
}
interface TextareaLine {
    segments: TextareaSegment[];
    y: number;
}
export interface TextareaLayout {
    lines: TextareaLine[];
    caret: {
        row: number;
        x: number;
    };
}
/**
 * Use the browser's line-breaking rules rather than approximating them with Canvas text metrics.
 * The mirror has the same content width and text styling as the transparent textarea.
 */
export declare function measureTextareaLayout(text: string, font: string, width: number, cursor: number): TextareaLayout | null;
export {};
