import { describe, expect, it, vi } from 'vitest';
import { drawText } from '../components/Text';
import { createNativeCanvasFrame } from '../react-native/scene';

function createContext() {
    return {
        font: '',
        textBaseline: 'top',
        textAlign: 'left',
        fillStyle: '#222',
        strokeStyle: '#000',
        lineWidth: 1,
        fillText: vi.fn(),
        measureText: vi.fn(() => ({ width: 30 })),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
}

describe('Text decoration', () => {
    it('draws underline and strikethrough for every rendered line', () => {
        const context = createContext();

        drawText(context, {
            text: 'one\ntwo',
            width: 100,
            textDecoration: 'underline overline line-through',
        });

        expect(context.stroke).toHaveBeenCalledOnce();
        expect(context.moveTo).toHaveBeenCalledTimes(6);
        expect(context.lineTo).toHaveBeenCalledTimes(6);
        expect(context.strokeStyle).toBe(context.fillStyle);
    });

    it('does not draw decoration when set to none', () => {
        const context = createContext();

        drawText(context, { text: 'plain', textDecoration: 'none' });

        expect(context.stroke).not.toHaveBeenCalled();
    });

    it('aligns the decoration with right-aligned glyphs', () => {
        const context = createContext();

        drawText(context, {
            text: 'label',
            width: 100,
            textAlign: 'right',
            textDecoration: 'underline',
        });

        expect(context.moveTo).toHaveBeenCalledWith(70, 14.4);
        expect(context.lineTo).toHaveBeenCalledWith(100, 14.4);
    });

    it('passes text decoration through to the React Native text layer', () => {
        const frame = createNativeCanvasFrame(
            [
                {
                    type: 'text',
                    key: 'decorated',
                    props: { text: 'decorated', textDecoration: 'line-through' },
                },
            ],
            100,
            40,
        );

        expect(frame.textLayers[0].textDecoration).toBe('line-through');
    });
});
