import { describe, expect, it, vi } from 'vitest';
import { drawDialog } from '../components/Dialog/dialog';

describe('drawDialog', () => {
    it('uses the configured panel background and border colors', () => {
        const fills: string[] = [];
        const strokes: string[] = [];
        const context = {
            canvas: { width: 800, height: 600 },
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(() => {
                if (typeof context.fillStyle === 'string') fills.push(context.fillStyle);
            }),
            stroke: vi.fn(() => {
                if (typeof context.strokeStyle === 'string') strokes.push(context.strokeStyle);
            }),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            measureText: vi.fn(() => ({ width: 0 })),
            fillStyle: '',
            strokeStyle: '',
            font: '',
            textBaseline: '',
            textAlign: '',
            lineWidth: 1,
        } as unknown as CanvasRenderingContext2D;

        drawDialog(context, {
            open: true,
            backgroundColor: '#f5f5f5',
            borderColor: '#123456',
        });

        expect(fills).toContain('#f5f5f5');
        expect(strokes).toContain('#123456');
    });

    it('defaults the panel background to white', () => {
        const fills: string[] = [];
        const context = {
            canvas: { width: 800, height: 600 },
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(() => {
                if (typeof context.fillStyle === 'string') fills.push(context.fillStyle);
            }),
            stroke: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            measureText: vi.fn(() => ({ width: 0 })),
            fillStyle: '',
            strokeStyle: '',
            font: '',
            textBaseline: '',
            textAlign: '',
            lineWidth: 1,
        } as unknown as CanvasRenderingContext2D;

        drawDialog(context, { open: true });

        expect(fills).toContain('#fff');
    });

    it('hides the footer divider and buttons when footer is null', () => {
        const context = {
            canvas: { width: 800, height: 600 },
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            stroke: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            measureText: vi.fn(() => ({ width: 0 })),
            fillStyle: '',
            strokeStyle: '',
            font: '',
            textBaseline: '',
            textAlign: '',
            lineWidth: 1,
        } as unknown as CanvasRenderingContext2D;

        drawDialog(context, { open: true, footer: null });

        expect(context.fillText).not.toHaveBeenCalled();
        expect(context.moveTo).not.toHaveBeenCalled();
    });

    it('hides only the cancel button when requested', () => {
        const context = {
            canvas: { width: 800, height: 600 },
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            stroke: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            measureText: vi.fn(() => ({ width: 0 })),
            fillStyle: '',
            strokeStyle: '',
            font: '',
            textBaseline: '',
            textAlign: '',
            lineWidth: 1,
        } as unknown as CanvasRenderingContext2D;

        drawDialog(context, { open: true, hideCancelButton: true });

        expect(context.fillText).toHaveBeenCalledOnce();
    });
});
