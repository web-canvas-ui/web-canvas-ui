import { describe, expect, it, vi } from 'vitest';
import { drawGlassCard } from '../glass-components/GlassCard';
import { prepareGlassSurface, refractBackdrop } from '../glass-components/GlassButton/logic';

vi.mock('../glass-components/GlassButton/logic', () => ({
    glassShadowRenderer: vi.fn(),
    prepareGlassSurface: vi.fn(),
    refractBackdrop: vi.fn(),
}));

describe('GlassCard', () => {
    it('preserves backdrop detail and clips the lens without transforming its children', () => {
        const gradient = { addColorStop: vi.fn() };
        const surface = {
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            clip: vi.fn(),
            drawImage: vi.fn(),
            fillRect: vi.fn(),
            createLinearGradient: () => gradient,
            createRadialGradient: () => gradient,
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

        expect(surface.roundRect).toHaveBeenCalledWith(0, 0, 200, 100, 18);
        expect(surface.clip).toHaveBeenCalledOnce();
        expect(Number.parseFloat(surface.filter.slice(5))).toBeLessThan(1);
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
        expect(context.drawImage).toHaveBeenCalledWith(layerCanvas, 0, 0, 400, 200, 0, 0, 200, 100);
    });

    it('forwards frosted mode and paints the configured translucent gradient', () => {
        const stops = vi.fn();
        const gradient = { addColorStop: stops };
        const surface = {
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            clip: vi.fn(),
            drawImage: vi.fn(),
            fillRect: vi.fn(),
            createLinearGradient: vi.fn(() => gradient),
            createRadialGradient: () => gradient,
            stroke: vi.fn(),
            filter: '',
        };
        const context = {
            save: vi.fn(),
            restore: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        vi.mocked(refractBackdrop).mockReturnValue({
            canvas: {} as HTMLCanvasElement,
            width: 200,
            height: 100,
        });
        vi.mocked(prepareGlassSurface).mockReturnValue({
            canvas: {} as HTMLCanvasElement,
            context: surface as unknown as CanvasRenderingContext2D,
            width: 400,
            height: 200,
        });
        drawGlassCard(context, {
            width: 200,
            height: 100,
            frosted: true,
            gradient: { from: '#80caff55', to: '#f4a8d166' },
        });
        expect(refractBackdrop).toHaveBeenLastCalledWith(context, 200, 100, false, 0, false, true);
        expect(surface.filter).toBe('blur(6px)');
        expect(surface.createLinearGradient).toHaveBeenCalledWith(0, 0, 200, 100);
        expect(stops).toHaveBeenCalledWith(0, '#80caff55');
        expect(stops).toHaveBeenCalledWith(1, '#f4a8d166');
        expect(() => drawGlassCard(context, { gradient: { from: 'red', to: '#ffffff' } })).toThrow(
            /gradient colors/,
        );
    });
});
