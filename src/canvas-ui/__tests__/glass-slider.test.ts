import { afterEach, describe, expect, it, vi } from 'vitest';
import { drawGlassSlider } from '../glass-components/GlassSlider';
import { drawGlassButton } from '../glass-components/GlassButton';
import { setWorkerThemeColors } from '../components/draw-utils';

vi.mock('../glass-components/GlassButton', () => ({ drawGlassButton: vi.fn() }));

afterEach(() => {
    setWorkerThemeColors({});
    vi.clearAllMocks();
});

describe('GlassSlider drawing', () => {
    it('draws the gradient on the active glass track and keeps the thumb gradient-free', () => {
        const progressGradient = { addColorStop: vi.fn() };
        const target = {
            canvas: {},
            fillStyle: '',
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            clip: vi.fn(),
            fillRect: vi.fn(),
            createLinearGradient: vi.fn(() => progressGradient),
            translate: vi.fn(),
            scale: vi.fn((_x: number, _y: number) => {}),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        const gradient = { from: '#ff000080', to: '#0000ff80' };
        drawGlassSlider(context, {
            width: 160,
            height: 32,
            min: 0,
            max: 100,
            value: 50,
            _hoverProgress: 0.6,
            _dragProgress: 1,
            frosted: true,
            gradient,
        });
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            1,
            context,
            expect.objectContaining({
                width: 144,
                height: 10,
                borderRadius: 5,
                frosted: true,
                _subtleSurface: true,
            }),
        );
        expect(context.createLinearGradient).toHaveBeenCalledWith(8, 11, 152, 11);
        expect(progressGradient.addColorStop).toHaveBeenNthCalledWith(1, 0, gradient.from);
        expect(progressGradient.addColorStop).toHaveBeenNthCalledWith(2, 1, gradient.to);
        expect(context.roundRect).toHaveBeenCalledWith(8, 11, 72, 10, 5);
        expect(context.fillRect).toHaveBeenCalledWith(8, 11, 144, 10);
        expect(context.translate).toHaveBeenCalledWith(80, 16);
        const [scaleX, scaleY] = target.scale.mock.calls[0];
        expect(scaleX).toBeGreaterThanOrEqual(1.6);
        expect(scaleY).toBe(scaleX);
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            2,
            context,
            expect.objectContaining({
                width: 16,
                height: 16,
                borderRadius: 8,
                _hoverProgress: 0.6,
            }),
        );
        expect(drawGlassButton).not.toHaveBeenNthCalledWith(
            2,
            context,
            expect.objectContaining({ gradient }),
        );
        expect(drawGlassButton).not.toHaveBeenNthCalledWith(
            2,
            context,
            expect.objectContaining({ frosted: true }),
        );
    });

    it('uses the slider theme as a transparent-to-opaque track gradient by default', () => {
        const progressGradient = { addColorStop: vi.fn() };
        const context = {
            canvas: {},
            fillStyle: '',
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            clip: vi.fn(),
            fillRect: vi.fn(),
            createLinearGradient: vi.fn(() => progressGradient),
            translate: vi.fn(),
            scale: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({
            '--canvas-ui-slider-active': 'rgb(23.5650623886%, 52.0544482256%, 92.3565062389%)',
        });
        drawGlassSlider(context, { value: 50 });
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            1,
            context,
            expect.objectContaining({
                width: 144,
                height: 10,
            }),
        );
        expect(drawGlassButton).not.toHaveBeenNthCalledWith(
            1,
            context,
            expect.objectContaining({ gradient: expect.anything() }),
        );
        expect(drawGlassButton).not.toHaveBeenNthCalledWith(
            2,
            context,
            expect.objectContaining({ gradient: expect.anything() }),
        );
        expect(progressGradient.addColorStop).toHaveBeenNthCalledWith(1, 0, '#3c85ec00');
        expect(progressGradient.addColorStop).toHaveBeenNthCalledWith(2, 1, '#3c85ec');
        setWorkerThemeColors({ '--canvas-ui-slider-active': '#389e0d' });
        drawGlassSlider(context, { value: 50 });
        expect(progressGradient.addColorStop).toHaveBeenNthCalledWith(3, 0, '#389e0d00');
        expect(progressGradient.addColorStop).toHaveBeenNthCalledWith(4, 1, '#389e0d');
    });
});
