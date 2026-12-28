import { describe, expect, it, vi } from 'vitest';
import { drawRect } from '../components/Rect/rect';

describe('Rect', () => {
    it('draws a linear gradient between custom normalized points', () => {
        const gradient = { addColorStop: vi.fn() };
        const context = {
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            createLinearGradient: vi.fn(() => gradient),
            fill: vi.fn(),
            fillStyle: '',
        } as unknown as CanvasRenderingContext2D;

        drawRect(context, {
            width: 200,
            height: 100,
            color: {
                type: 'linear',
                from: { x: 0.25, y: 0.1 },
                to: { x: 0.75, y: 0.9 },
                stops: [
                    { offset: 0, color: '#ff0000' },
                    { offset: 1, color: '#0000ff' },
                ],
            },
        });

        expect(context.createLinearGradient).toHaveBeenCalledWith(50, 10, 150, 90);
        expect(gradient.addColorStop).toHaveBeenNthCalledWith(1, 0, '#ff0000');
        expect(gradient.addColorStop).toHaveBeenNthCalledWith(2, 1, '#0000ff');
        expect(context.fill).toHaveBeenCalledOnce();
    });
});
