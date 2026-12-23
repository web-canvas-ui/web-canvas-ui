import { describe, expect, it, vi } from 'vitest';
import { drawInput } from '../components/Input';
import type { InputDrawProps } from '../components/Input';
import * as textareaLayout from '../components/Input/textarea-layout';
import { canvasFont } from '../components/draw-utils';

// 5px per glyph keeps the wrapping arithmetic readable, and the recorded fillRect calls expose where
// the caret was actually painted: the caret is the only 1px-wide rectangle in the drawing.
function makeContext(): {
    context: CanvasRenderingContext2D;
    rects: number[][];
    lines: { text: string; x: number; y: number }[];
    lineColors: string[];
} {
    const rects: number[][] = [];
    const lines: { text: string; x: number; y: number }[] = [];
    const lineColors: string[] = [];
    const context = {
        font: '',
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        textBaseline: '',
        canvas: {},
        beginPath: () => {},
        closePath: () => {},
        roundRect: () => {},
        rect: () => {},
        clip: () => {},
        save: () => {},
        restore: () => {},
        fill: () => {},
        stroke: () => {},
        fillRect: (x: number, y: number, w: number, h: number) => rects.push([x, y, w, h]),
        fillText: (text: string, x: number, y: number) => {
            lines.push({ text, x, y });
            lineColors.push(context.fillStyle);
        },
        measureText: (text: string) => ({ width: text.length * 5 }),
    };
    return {
        context: context as unknown as CanvasRenderingContext2D,
        rects,
        lines,
        lineColors,
    };
}

/** Draws a focused textarea and returns the caret plus the lines that were painted. */
function caretOf(props: InputDrawProps): {
    caret?: number[];
    lines: { text: string; y: number }[];
} {
    const { context, rects, lines } = makeContext();
    drawInput(context, { focused: true, ...props }, true);
    return { caret: rects.filter((rect) => rect[2] === 1).at(-1), lines };
}

const BASE: InputDrawProps = { width: 68, rows: 7, padding: 8, fontSize: 10 };
// 68 - 2 * 8 = 52 of usable width, 5px per glyph -> ten characters per line.
const LINE_HEIGHT = 10 * 1.35;
const CARET_INSET = (LINE_HEIGHT - 10) / 2;
const BASELINE_FROM_CARET = 8;

describe('single-line input caret', () => {
    it('aligns text and placeholder with the centered native input baseline', () => {
        const { context, lines } = makeContext();
        vi.spyOn(context, 'measureText').mockReturnValue({
            width: 20,
            fontBoundingBoxAscent: 24,
            fontBoundingBoxDescent: 6,
        } as TextMetrics);
        drawInput(context, { fontSize: 24, padding: 8, value: 'text', _scrollLeft: 3 });
        drawInput(context, { fontSize: 24, padding: 8, placeholder: 'placeholder' });
        const baseline = (24 * 1.35 + 16) / 2 + (24 - 6) / 2;
        expect(context.textBaseline).toBe('alphabetic');
        expect(lines[0]).toEqual({ text: 'text', x: 5, y: baseline });
        expect(lines[1]).toEqual({ text: 'placeholder', x: 8, y: baseline });
    });

    it('draws the clear icon slightly inside the right edge', () => {
        const { context, lines } = makeContext();
        drawInput(context, { width: 200, value: 'Ada', clearable: true, borderRadius: 16 });
        expect(lines.find((line) => line.text === '×')).toMatchObject({ x: 184 });
    });

    it('draws text and the focus border without an opaque fill for a glass surface', () => {
        const { context, lines } = makeContext();
        const fill = vi.spyOn(context, 'fill');
        const stroke = vi.spyOn(context, 'stroke');
        drawInput(context, { value: 'Glass', focused: true, _transparentSurface: true });
        expect(fill).not.toHaveBeenCalled();
        expect(stroke).toHaveBeenCalledOnce();
        expect(lines[0].text).toBe('Glass');
    });

    it('sizes input and textarea drawing from padding and rows', () => {
        const { context } = makeContext();
        const roundRect = vi.spyOn(context, 'roundRect');
        drawInput(context, { width: 120, fontSize: 20, padding: 5 });
        expect(roundRect).toHaveBeenLastCalledWith(0, 0, 120, 37, 4);
        drawInput(context, { width: 120, fontSize: 20, padding: 5, rows: 3 }, true);
        expect(roundRect).toHaveBeenLastCalledWith(0, 0, 120, 91, 4);
    });

    it('hides the canvas caret only while text is selected', () => {
        const selected = makeContext();
        drawInput(selected.context, {
            focused: true,
            value: 'hello',
            cursorPos: 1,
            _selectionActive: true,
        });
        expect(selected.rects.some((rect) => rect[2] === 1)).toBe(false);
        const collapsed = makeContext();
        drawInput(collapsed.context, { focused: true, value: 'hello', cursorPos: 1 });
        expect(collapsed.rects.some((rect) => rect[2] === 1)).toBe(true);
    });

    it('draws scrolled text without a second canvas caret', () => {
        const { context, rects, lines } = makeContext();
        drawInput(context, {
            type: 'email',
            focused: true,
            value: 'long@example.com',
            cursorPos: 3,
            _scrollLeft: 20,
            _nativeEmailCaret: true,
        });
        expect(lines[0]).toMatchObject({ text: 'long@example.com', x: -12 });
        expect(rects.some((rect) => rect[2] === 1)).toBe(false);
    });

    it('keeps canvas caret rendering when the input bridge does not supply a native caret', () => {
        const { context, rects } = makeContext();
        drawInput(context, { type: 'email', focused: true, value: 'abc', cursorPos: 1 });
        const caret = rects.find((rect) => rect[2] === 1);
        expect(caret?.[0]).toBe(13);
        expect(caret?.[1]).toBeCloseTo(10.45);
    });

    it('keeps the text and canvas caret aligned during horizontal scrolling', () => {
        const { context, rects, lines } = makeContext();
        drawInput(context, {
            type: 'text',
            focused: true,
            value: 'abcdefgh',
            cursorPos: 5,
            _scrollLeft: 10,
        });
        expect(lines[0]).toMatchObject({ text: 'abcdefgh', x: -2 });
        const caret = rects.find((rect) => rect[2] === 1);
        expect(caret?.[0]).toBe(23);
        expect(caret?.[1]).toBeCloseTo(10.45);
    });

    it('uses the detected native caret for number inputs', () => {
        const { context, rects } = makeContext();
        drawInput(context, { type: 'number', focused: true, value: '123', _nativeCaret: true });
        expect(rects.some((rect) => rect[2] === 1)).toBe(false);
    });

    it('does not draw a second caret when the input bridge supplies a native text caret', () => {
        const { context, rects } = makeContext();
        drawInput(context, { type: 'text', focused: true, value: 'abc', _nativeCaret: true });
        expect(rects.some((rect) => rect[2] === 1)).toBe(false);
    });

    it('leaves text and selection to the native input while keeping the clear button', () => {
        const { context, lines, rects } = makeContext();
        drawInput(context, {
            value: 'abc',
            focused: true,
            clearable: true,
            _nativeText: true,
        });
        expect(lines.map((line) => line.text)).toEqual(['×']);
        expect(rects.some((rect) => rect[2] === 1)).toBe(false);
    });
});

describe('textarea caret', () => {
    it('does not draw a duplicate scrollbar over an overflowing native textarea', () => {
        for (const nativeText of [false, true]) {
            const { context, rects } = makeContext();
            const roundRect = vi.spyOn(context, 'roundRect');
            drawInput(
                context,
                {
                    ...BASE,
                    rows: 2,
                    value: 'first\nsecond\nthird\nfourth',
                    _nativeText: nativeText,
                },
                true,
            );
            expect(rects.some(([x, , width]) => x === 63 && width === 5)).toBe(!nativeText);
            expect(roundRect.mock.calls.some((call) => call[2] === 3)).toBe(!nativeText);
        }
    });

    it('does not paint text, placeholder, selection, or caret over a native textarea', () => {
        for (const value of ['first\nsecond', '']) {
            const { context, lines, rects } = makeContext();
            drawInput(
                context,
                {
                    ...BASE,
                    value,
                    placeholder: 'Placeholder',
                    focused: true,
                    cursorPos: 0,
                    _selectionActive: true,
                    _selectionEnd: 3,
                    _nativeText: true,
                },
                true,
            );
            expect(lines).toEqual([]);
            expect(rects).toEqual([]);
        }
    });

    it('aligns the text baseline with the native line box using font metrics', () => {
        const { context, lines } = makeContext();
        vi.spyOn(context, 'measureText').mockReturnValue({
            width: 20,
            fontBoundingBoxAscent: 24,
            fontBoundingBoxDescent: 6,
        } as TextMetrics);
        drawInput(context, { fontSize: 24, padding: 8, value: 'first\nsecond' }, true);
        expect(context.textBaseline).toBe('alphabetic');
        expect(lines[0].y).toBeCloseTo(8 + (32.4 - 30) / 2 + 24);
        expect(lines[1].y - lines[0].y).toBeCloseTo(32.4);
    });

    it('uses the browser layout in a worker and rejects snapshots for outdated text or width', () => {
        const layout = {
            lines: [
                { segments: [{ text: 'abc-', x: 0, start: 0 }], y: 0 },
                { segments: [{ text: 'defgh', x: 0, start: 4 }], y: 13.5 },
            ],
            caret: { row: 1, x: 25 },
        };
        const props: InputDrawProps = {
            ...BASE,
            value: 'abc-defgh',
            _nativeCaret: true,
            _textareaLayout: {
                text: 'abc-defgh',
                font: canvasFont(10),
                width: 52,
                cursor: 9,
                layout,
            },
        };
        expect(caretOf(props).lines.map((line) => line.text)).toEqual(['abc-', 'defgh']);
        expect(caretOf({ ...props, value: 'abcdefghi' }).lines.map((line) => line.text)).toEqual([
            'abcdefghi',
        ]);
        expect(
            caretOf({ ...props, _scrollClientWidth: 58 }).lines.map((line) => line.text),
        ).toEqual(['abc-defg', 'h']);
    });

    it('paints the selection at font height centered within each line box', () => {
        const layout = vi.spyOn(textareaLayout, 'measureTextareaLayout').mockReturnValue({
            lines: [
                { segments: [{ text: 'abcd', x: 0, start: 0 }], y: 0 },
                { segments: [{ text: 'efgh', x: 0, start: 5 }], y: 32.4 },
            ],
            caret: { row: 1, x: 0 },
        });
        try {
            const { context, rects, lineColors } = makeContext();
            drawInput(
                context,
                {
                    ...BASE,
                    fontSize: 24,
                    color: '#123456',
                    value: 'abcd\nefgh',
                    cursorPos: 1,
                    _selectionActive: true,
                    _selectionEnd: 6,
                },
                true,
            );
            expect(rects).toHaveLength(2);
            expect(rects[0]).toEqual([13, expect.closeTo(12.2), 15, 24]);
            expect(rects[1]).toEqual([8, expect.closeTo(44.6), 5, 24]);
            expect(lineColors).toEqual(['#123456', '#123456']);
        } finally {
            layout.mockRestore();
        }
    });

    it('does not draw a second caret when the bridge supplies a native one', () => {
        const result = caretOf({ ...BASE, value: 'first\nsecond', _nativeCaret: true });
        expect(result.caret).toBeUndefined();
        expect(result.lines.map((line) => line.text)).toEqual(['first', 'second']);
    });

    it('draws text and caret using the browser layout for mixed-language text', () => {
        const layout = vi.spyOn(textareaLayout, 'measureTextareaLayout').mockReturnValue({
            lines: [
                { segments: [{ text: '中文', x: 0, start: 0 }], y: 0 },
                { segments: [{ text: 'english', x: 0, start: 2 }], y: 13.5 },
                { segments: [{ text: '中文', x: 0, start: 9 }], y: 27 },
                { segments: [{ text: 'english', x: 0, start: 11 }], y: 40.25 },
            ],
            caret: { row: 3, x: 10 },
        });
        try {
            const { caret, lines } = caretOf({
                ...BASE,
                value: '中文english中文english',
                cursorPos: 12,
            });
            expect(lines.map((line) => line.text)).toEqual(['中文', 'english', '中文', 'english']);
            expect(caret).toEqual([18, 48.25 + CARET_INSET, 1, 10]);
        } finally {
            layout.mockRestore();
        }
    });

    it('follows hard line breaks down the box', () => {
        const props = { ...BASE, value: 'aa\nbb\ncc' };
        expect(caretOf({ ...props, cursorPos: 0 }).caret?.[1]).toBe(8 + CARET_INSET);
        expect(caretOf({ ...props, cursorPos: 3 }).caret?.[1]).toBe(8 + LINE_HEIGHT + CARET_INSET);
        expect(caretOf({ ...props, cursorPos: 9 }).caret?.[1]).toBe(
            8 + 2 * LINE_HEIGHT + CARET_INSET,
        );
    });

    it('paints the caret on the line the text itself was wrapped onto', () => {
        // A soft-wrapped paragraph: the caret is resolved from a character index, so its row has to
        // come out of the same wrapping the painter used, or it lands a line away from the glyph.
        const props = { ...BASE, value: 'a'.repeat(24) };
        for (const cursorPos of [0, 9, 11, 19, 23]) {
            const { caret, lines } = caretOf({ ...props, cursorPos });
            const charactersPerLine = 10;
            const row = Math.floor(cursorPos / charactersPerLine);
            expect(caret).toBeDefined();
            expect(caret?.[1]).toBeCloseTo(lines[row].y - BASELINE_FROM_CARET);
            expect(caret?.[0]).toBe(8 + (cursorPos % charactersPerLine) * 5);
        }
    });

    it('scrolls the caret together with the text', () => {
        const props: InputDrawProps = {
            ...BASE,
            value: 'a'.repeat(60),
            _scrollHeight: 200,
            _scrollTop: 30,
            cursorPos: 45,
        };
        const { caret, lines } = caretOf(props);
        // Line 4 is the line the offset sits on, and both it and the caret carry the scroll offset.
        expect(caret?.[1]).toBeCloseTo(lines[4].y - BASELINE_FROM_CARET);
        expect(caret?.[1]).toBe(8 + 4 * LINE_HEIGHT - 30 + CARET_INSET);
    });

    it('keeps the caret off the box once it is scrolled out of view', () => {
        const { caret } = caretOf({
            ...BASE,
            rows: 1,
            value: 'aa\nbb\ncc\ndd',
            cursorPos: 12,
        });
        expect(caret).toBeUndefined();
    });

    it('fills each line character by character and keeps the caret at the wrap', () => {
        const props = { ...BASE, value: 'aaa aaa aaaa' };
        const { caret, lines } = caretOf({ ...props, cursorPos: 10 });
        expect(lines.map((line) => line.text)).toEqual(['aaa aaa aa', 'aa']);
        expect(caret?.[1]).toBeCloseTo(lines[1].y - BASELINE_FROM_CARET);
        expect(caret?.[0]).toBe(8);
        expect(caretOf({ ...props, cursorPos: 8 }).caret?.[1]).toBeCloseTo(
            lines[0].y - BASELINE_FROM_CARET,
        );
        expect(caretOf({ ...props, cursorPos: 8 }).caret?.[0]).toBe(48);
    });

    it('uses the remaining space after a hyphen before wrapping', () => {
        const { lines, caret } = caretOf({ ...BASE, value: '12345-12345', cursorPos: 10 });
        expect(lines.map((line) => line.text)).toEqual(['12345-1234', '5']);
        expect(caret?.[1]).toBeCloseTo(lines[1].y - BASELINE_FROM_CARET);
        expect(caret?.[0]).toBe(8);
    });

    it('wraps at the content width the DOM element reported, not the probe estimate', () => {
        // A scrollbar style the probe cannot see (overlay/fluent) still shrinks the transparent
        // textarea's clientWidth; the reported value has to win so both wrappings stay identical.
        const props: InputDrawProps = {
            ...BASE,
            value: 'a'.repeat(20),
            _scrollClientWidth: 58,
            cursorPos: 9,
        };
        const { caret, lines } = caretOf(props);
        // 68 - 10 (gutter) - 16 (padding) = 42px -> eight characters per line, so position 9 is
        // the second character of line 2.
        expect(lines.map((line) => line.text)).toEqual([
            'a'.repeat(8),
            'a'.repeat(8),
            'a'.repeat(4),
        ]);
        expect(caret?.[1]).toBeCloseTo(lines[1].y - BASELINE_FROM_CARET);
        expect(caret?.[0]).toBe(8 + 1 * 5);
    });

    it('places the caret around consecutive hard breaks on the right line', () => {
        const props = { ...BASE, value: 'a\n\nb' };
        // Before the first newline: end of line 1, not the empty line below it.
        expect(caretOf({ ...props, cursorPos: 1 }).caret?.[1]).toBe(8 + CARET_INSET);
        // Between the two newlines: the empty line.
        expect(caretOf({ ...props, cursorPos: 2 }).caret?.[1]).toBe(8 + LINE_HEIGHT + CARET_INSET);
        // After the second newline: start of line 3.
        const third = caretOf({ ...props, cursorPos: 3 });
        expect(third.caret?.[1]).toBe(8 + 2 * LINE_HEIGHT + CARET_INSET);
        expect(third.caret?.[0]).toBe(8);
    });

    it('wraps English words at word boundaries when _wordWrap is enabled', () => {
        // 52px content width (10 chars at 5px/glyph): 'Hello world' wraps before 'world',
        // CJK + English wraps before 'world', and an over-long word falls back to char wrapping.
        expect(
            caretOf({ ...BASE, value: 'Hello world', _wordWrap: true }).lines.map(
                (line) => line.text,
            ),
        ).toEqual(['Hello ', 'world']);
        expect(
            caretOf({ ...BASE, value: '你好世界helloworld', _wordWrap: true }).lines.map(
                (line) => line.text,
            ),
        ).toEqual(['你好世界', 'helloworld']);
        expect(
            caretOf({ ...BASE, value: 'abcdefghijkl', _wordWrap: true }).lines.map(
                (line) => line.text,
            ),
        ).toEqual(['abcdefghij', 'kl']);
    });

    it('scrolls canvas text and scrollbar thumb with the caret when _scrollTop is not reported on nativeCaret', () => {
        const overflow = Array.from({ length: 10 }, (_, index) => `line${index}`).join('\n');
        const { context, lines } = makeContext();
        const roundRect = vi.fn();
        context.roundRect = roundRect;
        drawInput(
            context,
            {
                ...BASE,
                rows: 2,
                focused: true,
                _nativeCaret: true,
                value: overflow,
                cursorPos: overflow.length,
            },
            true,
        );
        const thumbCall = roundRect.mock.calls.find((call) => call[2] === 3);
        expect(thumbCall).toBeDefined();
        expect(thumbCall![1]).toBeGreaterThan(0);
        // The last line should be visible inside the 2-row box rather than stuck at scrollTop = 0.
        expect(lines.at(-1)!.y).toBeLessThan(2 * LINE_HEIGHT + 16);
    });
});
