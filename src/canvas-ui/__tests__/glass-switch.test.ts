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
    it('uses the switch theme and positions a glass thumb at the animated location', () => {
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
            scale: vi.fn(),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({ '--canvas-ui-switch-on': '#2468ac' });
        drawGlassSwitch(context, { checked: true, _glassPosition: 0.5, _hoverProgress: 0.6 });
        expect(fills).toEqual(['#2468ac']);
        expect(context.translate).toHaveBeenCalledWith(22, 12);
        expect(context.scale).toHaveBeenCalledWith(1.75, 1.75);
        expect(drawGlassButton).toHaveBeenCalledWith(
            context,
            expect.objectContaining({ width: 18, height: 18, _hoverProgress: 0.6 }),
        );
        drawGlassSwitch(context, { checked: true, _glassPosition: 1 });
        expect(context.scale).toHaveBeenLastCalledWith(1, 1);
    });

    it('does not draw invalid dimensions', () => {
        const context = {} as CanvasRenderingContext2D;
        drawGlassSwitch(context, { width: 0 });
        expect(drawGlassButton).not.toHaveBeenCalled();
    });
});
