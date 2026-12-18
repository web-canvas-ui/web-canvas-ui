import { describe, expect, it, vi } from 'vitest';
import { drawFitMedia } from '../components/draw-utils';

function mockContext() {
    return {
        beginPath: vi.fn(),
        rect: vi.fn(),
        clip: vi.fn(),
        drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
}

describe('Image objectPosition', () => {
    it('uses source-pixel coordinates to select the crop for an unscaled image', () => {
        const context = mockContext();
        const source = {} as CanvasImageSource;

        drawFitMedia(context, source, 200, 200, 100, 100, 'none', { x: 0, y: 100 });

        expect(context.drawImage).toHaveBeenCalledWith(source, 0, 100, 100, 100, 0, 0, 100, 100);
    });

    it('selects the corresponding source crop when using cover', () => {
        const context = mockContext();
        const source = {} as CanvasImageSource;

        drawFitMedia(context, source, 200, 100, 100, 100, 'cover', { x: 75, y: 0 });

        expect(context.drawImage).toHaveBeenCalledWith(source, 75, 0, 100, 100, 0, 0, 100, 100);
    });

    it('centers a crop when objectPosition is omitted', () => {
        const context = mockContext();
        const source = {} as CanvasImageSource;

        drawFitMedia(context, source, 256, 256, 100, 100, 'none');

        expect(context.drawImage).toHaveBeenCalledWith(source, 78, 78, 100, 100, 0, 0, 100, 100);
    });

    it('rejects a crop origin beyond the available source pixels', () => {
        const context = mockContext();

        expect(() =>
            drawFitMedia(context, {} as CanvasImageSource, 200, 200, 100, 100, 'none', {
                x: 101,
                y: 0,
            }),
        ).toThrow('objectPosition.x cannot exceed 100 source pixels');
    });
});
