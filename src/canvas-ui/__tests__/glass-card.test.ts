import { describe, expect, it, vi } from 'vitest';
import { drawGlassCard } from '../glass-components/GlassCard';
import { prepareGlassSurface, refractBackdrop } from '../glass-components/GlassButton/logic';

vi.mock('../glass-components/GlassButton/logic', () => ({
    prepareGlassSurface: vi.fn(),
    refractBackdrop: vi.fn(),
}));

describe('GlassCard', () => {
    it('blurs the current backdrop and paints a translucent white surface', () => {
        const colors: unknown[] = [];
        const gradient = { addColorStop: vi.fn() };
        const surface = {
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            clip: vi.fn(),
            drawImage: vi.fn(),
            fillRect() {
                colors.push(this.fillStyle);
            },
            createLinearGradient: () => gradient,
            fillStyle: undefined as unknown,
            lineWidth: 0,
            strokeStyle: '',
            stroke: vi.fn(),
            filter: '',
        };
        const context = {
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        const backdropCanvas = {};
        const layerCanvas = {};
        vi.mocked(refractBackdrop).mockReturnValue({
            canvas: backdropCanvas as HTMLCanvasElement,
            width: 200,
            height: 100,
        });
        vi.mocked(prepareGlassSurface).mockReturnValue({
            canvas: layerCanvas as HTMLCanvasElement,
            context: surface as unknown as CanvasRenderingContext2D,
            width: 400,
            height: 200,
        });

        drawGlassCard(context, { width: 200, height: 100 });

        expect(refractBackdrop).toHaveBeenCalledWith(context, 200, 100, false);
        expect(surface.filter).toBe('blur(10px)');
        expect(surface.drawImage).toHaveBeenCalledWith(
            backdropCanvas,
            0,
            0,
            200,
            100,
            0,
            0,
            200,
            100,
        );
        expect(colors).toContain('rgba(255, 255, 255, 0.32)');
        expect(context.drawImage).toHaveBeenCalledWith(layerCanvas, 0, 0, 400, 200, 0, 0, 200, 100);
    });
});
