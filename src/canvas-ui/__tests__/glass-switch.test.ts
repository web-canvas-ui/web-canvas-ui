import { afterEach, describe, expect, it, vi } from 'vitest';
import { setWorkerThemeColors } from '../components/draw-utils';
import { drawGlassSwitch } from '../glass-components/GlassSwitch';
import { drawGlassButton } from '../glass-components/GlassButton';

vi.mock('../glass-components/GlassButton', () => ({ drawGlassButton: vi.fn() }));

afterEach(() => {
    setWorkerThemeColors({});
    vi.clearAllMocks();
});

describe('GlassSwitch drawing', () => {
    it('uses the theme for the translucent on track and positions the glass thumb', () => {
        const fills: { color: string; alpha: number }[] = [];
        const alphas: number[] = [];
        const target = {
            canvas: {},
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 0,
            globalAlpha: 1,
            save: vi.fn(() => alphas.push(target.globalAlpha)),
            restore: vi.fn(() => {
                const alpha = alphas.pop();
                if (alpha !== undefined) target.globalAlpha = alpha;
            }),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(() => fills.push({ color: target.fillStyle, alpha: target.globalAlpha })),
            stroke: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({ '--canvas-ui-switch-on': '#2468ac' });
        drawGlassSwitch(context, { checked: true, _glassPosition: 0.5, _hoverProgress: 0.6 });
        expect(fills[0]).toEqual({ color: '#2468ac', alpha: 0.6 });
        expect(context.roundRect).toHaveBeenCalledWith(0, 0, 44, 24, 12);
        expect(context.translate).toHaveBeenCalledWith(22, 12);
        expect(context.scale).toHaveBeenCalledWith(1.75, 1.75);
        expect(drawGlassButton).toHaveBeenCalledWith(
            context,
            expect.objectContaining({ width: 18, height: 18, _hoverProgress: 0.6 }),
        );
        drawGlassSwitch(context, { checked: true, _glassPosition: 1 });
        expect(context.scale).toHaveBeenLastCalledWith(1, 1);
        drawGlassSwitch(context, { checked: false });
        expect(fills[2]).toEqual({ color: 'rgba(80, 90, 105, 0.22)', alpha: 1 });
    });
});
