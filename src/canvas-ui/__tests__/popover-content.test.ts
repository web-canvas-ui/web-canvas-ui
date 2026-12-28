import { describe, expect, it, vi } from 'vitest';
import { drawPopupContent } from '../components/Popup/popup';

describe('drawPopupContent', () => {
    it('uses custom PopoverContent background and border colors', () => {
        const fills: string[] = [];
        const strokes: string[] = [];
        const context = {
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(() => {
                if (typeof context.fillStyle === 'string') fills.push(context.fillStyle);
            }),
            stroke: vi.fn(() => {
                if (typeof context.strokeStyle === 'string') strokes.push(context.strokeStyle);
            }),
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
        } as unknown as CanvasRenderingContext2D;

        drawPopupContent(context, {
            width: 120,
            height: 80,
            backgroundColor: '#f0f0f0',
            borderColor: '#123456',
        });

        expect(fills).toContain('#f0f0f0');
        expect(strokes).toContain('#123456');
    });
});
