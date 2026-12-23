import { describe, expect, it, vi } from 'vitest';
import { drawUpload } from '../components/Upload';
import { drawIcon } from '../components/Icon';

vi.mock('../components/Icon', () => ({ drawIcon: vi.fn() }));

describe('upload button', () => {
    it('centers its label against the icon and falls back without ink metrics', () => {
        const measureText = vi.fn(() => ({
            width: 70,
            actualBoundingBoxAscent: 6,
            actualBoundingBoxDescent: 2,
        }));
        const context = {
            canvas: {},
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            fillText: vi.fn(),
            measureText,
        } as unknown as CanvasRenderingContext2D;

        drawUpload(context, {});
        expect(context.translate).toHaveBeenCalledWith(13.5, 11.5);
        expect(drawIcon).toHaveBeenCalledWith(
            context,
            expect.objectContaining({ name: 'upload', size: 17 }),
        );
        expect(context.fillText).toHaveBeenLastCalledWith('Choose File', 36.5, 22);

        measureText.mockReturnValue({
            width: 70,
            actualBoundingBoxAscent: NaN,
            actualBoundingBoxDescent: NaN,
        });
        drawUpload(context, {});
        expect(context.fillText).toHaveBeenLastCalledWith('Choose File', 36.5, 20);
    });
});
