import { describe, expect, it, vi } from 'vitest';
import { drawCircle } from '../components/Circle/circle';

describe('Circle', () => {
    it('draws a conic gradient rotating clockwise from the top of the circle', () => {
        const gradient = { addColorStop: vi.fn() };
        const context = {
            beginPath: vi.fn(),
            arc: vi.fn(),
            createConicGradient: vi.fn(() => gradient),
            fill: vi.fn(),
            fillStyle: '',
        } as unknown as CanvasRenderingContext2D;

        drawCircle(context, {
            radius: 20,
            color: {
                type: 'conic',
                stops: [
                    { offset: 0, color: '#ff0000' },
                    { offset: 1, color: '#0000ff' },
                ],
            },
        });

        expect(context.createConicGradient).toHaveBeenCalledWith(-Math.PI / 2, 0, 0);
        expect(gradient.addColorStop).toHaveBeenNthCalledWith(1, 0, '#ff0000');
        expect(gradient.addColorStop).toHaveBeenNthCalledWith(2, 1, '#0000ff');
    });

    it('draws a radial gradient from the fixed center to the circle edge', () => {
        const gradient = { addColorStop: vi.fn() };
        const context = {
            beginPath: vi.fn(),
            arc: vi.fn(),
            createRadialGradient: vi.fn(() => gradient),
            fill: vi.fn(),
            fillStyle: '',
        } as unknown as CanvasRenderingContext2D;

        drawCircle(context, {
            radius: 20,
            color: {
                type: 'radial',
                stops: [
                    { offset: 0, color: '#ff0000' },
                    { offset: 1, color: '#0000ff' },
                ],
            },
        });

        expect(context.createRadialGradient).toHaveBeenCalledWith(0, 0, 0, 0, 0, 20);
        expect(gradient.addColorStop).toHaveBeenNthCalledWith(1, 0, '#ff0000');
        expect(gradient.addColorStop).toHaveBeenNthCalledWith(2, 1, '#0000ff');
    });
});
