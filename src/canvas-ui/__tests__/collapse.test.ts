import { describe, expect, it, vi } from 'vitest';
import { drawCollapseItem } from '../components/Collapse';
import { nativePalette } from '../react-native/theme';

function makeContext() {
    const fills: string[] = [];
    const strokes: string[] = [];
    const context = {
        canvas: {},
        fillStyle: '',
        strokeStyle: '',
        beginPath: vi.fn(),
        roundRect: vi.fn(),
        fill: vi.fn(() => fills.push(context.fillStyle)),
        stroke: vi.fn(() => strokes.push(context.strokeStyle)),
        save: vi.fn(),
        restore: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        fillText: vi.fn(),
        measureText: (text: string) => ({ width: Array.from(text).length * 8 }),
    };
    return {
        context: context as unknown as CanvasRenderingContext2D,
        calls: context,
        fills,
        strokes,
    };
}

describe('collapse header rendering', () => {
    it('centers header glyphs without moving the indicator', () => {
        const { context, calls } = makeContext();
        context.measureText = vi.fn(
            () =>
                ({
                    width: 40,
                    actualBoundingBoxAscent: 6,
                    actualBoundingBoxDescent: 2,
                }) as TextMetrics,
        );
        drawCollapseItem(context, { id: 'one', title: 'Title', _collapseWidth: 120 });
        expect(calls.fillText).toHaveBeenCalledWith('Title', 16, 22);
        expect(calls.moveTo).toHaveBeenCalledWith(98, 16);
    });

    it('uses the same default background and border as the native theme', () => {
        const { context, fills, strokes } = makeContext();
        drawCollapseItem(context, { id: 'one', title: 'Title' });
        const palette = nativePalette();

        expect(fills[0]).toBe(palette['--canvas-ui-collapse-header-background']);
        expect(strokes[0]).toBe(palette['--canvas-ui-collapse-border']);
    });

    it('uses the configured border radius', () => {
        const { context, calls } = makeContext();
        drawCollapseItem(context, {
            id: 'one',
            title: 'Title',
            _collapseBorderRadius: 14,
        });

        expect(calls.roundRect).toHaveBeenCalledWith(0.5, 0.5, 299, 39, 14);
    });

    it('reserves space for the indicator and honors custom colors', () => {
        const { context, calls, fills, strokes } = makeContext();
        drawCollapseItem(context, {
            id: 'one',
            title: 'A very long title',
            _collapseWidth: 120,
            _expanded: true,
            backgroundColor: '#112233',
            borderColor: '#445566',
            textColor: '#778899',
        });

        expect(fills).toEqual(['#112233']);
        expect(strokes).toEqual(['#445566', '#778899']);
        expect(calls.fillText).toHaveBeenCalledWith('A very …', 16, 20);
        expect(calls.moveTo).toHaveBeenCalledWith(96, 18);
        expect(calls.lineTo).toHaveBeenCalledWith(100, 22);
    });

    it('draws a disabled collapsed indicator using the disabled color', () => {
        const { context, calls, strokes } = makeContext();
        drawCollapseItem(context, {
            id: 'two',
            title: 'Disabled',
            disabled: true,
            textColor: '#123456',
            _collapseWidth: 120,
        });

        expect(calls.fillText).toHaveBeenCalledWith('Disabled', 16, 20);
        expect(strokes[1]).toBe('#bfbfbf');
        expect(calls.moveTo).toHaveBeenCalledWith(98, 16);
        expect(calls.lineTo).toHaveBeenCalledWith(102, 20);
    });

    it('omits the indicator when the header is too narrow', () => {
        const { context, calls, strokes } = makeContext();
        drawCollapseItem(context, { id: 'small', title: 'Small', _collapseWidth: 40 });

        expect(strokes).toHaveLength(1);
        expect(calls.moveTo).not.toHaveBeenCalled();
    });
});
