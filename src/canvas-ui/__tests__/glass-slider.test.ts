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
    it('uses the themed blue fill and draws its thumb as a glass button', () => {
        const fills: string[] = [];
        const target = {
            canvas: {},
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 0,
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(() => fills.push(target.fillStyle)),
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
        expect(fills).toContain('#2468ac');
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
