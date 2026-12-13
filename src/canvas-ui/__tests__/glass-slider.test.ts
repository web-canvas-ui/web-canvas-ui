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
    it('uses the theme for the translucent filled track and draws a glass thumb', () => {
        const fills: { color: string; alpha: number }[] = [];
        const target = {
            canvas: {},
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 0,
            globalAlpha: 1,
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(() => fills.push({ color: target.fillStyle, alpha: target.globalAlpha })),
            stroke: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn((_x: number, _y: number) => {}),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({ '--canvas-ui-slider-active': '#2468ac' });
        drawGlassSlider(context, {
            width: 160,
            height: 32,
            min: 0,
            max: 100,
            value: 50,
            _hoverProgress: 0.6,
            _dragProgress: 1,
        });
        expect(fills).toEqual([
            { color: 'rgba(80, 90, 105, 0.22)', alpha: 1 },
            { color: '#2468ac', alpha: 0.6 },
        ]);
        expect(context.translate).toHaveBeenCalledWith(80, 16);
        const [scaleX, scaleY] = target.scale.mock.calls[0];
        expect(scaleX).toBeGreaterThanOrEqual(1.6);
        expect(scaleY).toBe(scaleX);
        expect(drawGlassButton).toHaveBeenCalledWith(
            context,
            expect.objectContaining({
                width: 16,
                height: 16,
                borderRadius: 8,
                _hoverProgress: 0.6,
            }),
        );
    });
});
