import { afterEach, describe, expect, it, vi } from 'vitest';
import { measureTextareaLayout } from '../components/Input/textarea-layout';

afterEach(() => vi.unstubAllGlobals());

describe('browser textarea layout', () => {
    it('uses browser line boundaries and keeps tabs and empty lines in the caret positions', () => {
        const text = '中abc中文\tdef\n\nend';
        const rows = [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 2, 3, 3, 3];
        const lefts = [0, 5, 10, 15, 0, 5, 10, 40, 45, 50, 55, 0, 0, 5, 10];
        let index = 0;
        const remove = vi.fn();
        const style: Record<string, string> = {};
        const createRange = vi.fn(() => ({
            setStart: (_node: unknown, offset: number) => {
                index = offset;
            },
            setEnd: () => {},
            getBoundingClientRect: () => ({
                top: rows[index] * 14,
                left: lefts[index],
                right: lefts[index] + (text[index] === '\n' ? 0 : 5),
            }),
        }));
        const fakeDocument = {
            body: { appendChild: () => {} },
            createTextNode: () => ({}),
            createElement: () => ({
                style,
                appendChild: () => {},
                getBoundingClientRect: () => ({ left: 0, width: 52 }),
                remove,
            }),
            createRange,
        };
        vi.stubGlobal('document', fakeDocument);

        const layout = measureTextareaLayout(text, '10px test', 52, 8);
        expect(style.wordBreak).toBe('break-all');
        expect(layout?.lines.map((line) => line.segments)).toEqual([
            [{ text: '中abc', x: 0, start: 0 }],
            [
                { text: '中文', x: 0, start: 4 },
                { text: 'def', x: 40, start: 7 },
            ],
            [],
            [{ text: 'end', x: 0, start: 12 }],
        ]);
        expect(layout?.caret).toEqual({ row: 1, x: 45 });
        expect(layout?.lines.map((line) => line.y)).toEqual([0, 14, 28, 42]);
        expect(measureTextareaLayout(text, '10px test', 52, 12)?.caret).toEqual({ row: 3, x: 0 });
        expect(measureTextareaLayout(text, '10px test', 52, 15)?.caret).toEqual({ row: 3, x: 15 });
        expect(remove).toHaveBeenCalledTimes(3);
        expect(measureTextareaLayout(text, '10px test', 52, 15)?.caret).toEqual({ row: 3, x: 15 });
        expect(createRange).toHaveBeenCalledTimes(3);
        expect(measureTextareaLayout(text.slice(0, 12), '10px test', 52, 12)?.caret).toEqual({
            row: 3,
            x: 0,
        });
    });
});
