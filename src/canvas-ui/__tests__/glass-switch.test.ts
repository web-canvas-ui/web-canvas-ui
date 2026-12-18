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
    it('draws a full glass gradient track and keeps the thumb gradient-free', () => {
        const target = {
            canvas: {},
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        const gradient = { from: '#ff000080', to: '#0000ff80' };
        drawGlassSwitch(context, {
            checked: true,
            _glassPosition: 0.5,
            _hoverProgress: 0.6,
            frosted: true,
            gradient,
        });
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            1,
            context,
            expect.objectContaining({
                width: 44,
                height: 24,
                borderRadius: 12,
                frosted: true,
                gradient,
                _externalHoverTransform: true,
            }),
        );
        expect(context.translate).toHaveBeenCalledWith(22, 12);
        expect(context.scale).toHaveBeenCalledWith(1.75, 1.75);
        expect(drawGlassButton).toHaveBeenCalledWith(
            context,
            expect.objectContaining({
                width: 18,
                height: 18,
                _hoverProgress: 0.6,
            }),
        );
        expect(drawGlassButton).not.toHaveBeenNthCalledWith(
            2,
            context,
            expect.objectContaining({ frosted: true }),
        );
        expect(drawGlassButton).not.toHaveBeenNthCalledWith(
            2,
            context,
            expect.objectContaining({ gradient }),
        );
        drawGlassSwitch(context, { checked: true, _glassPosition: 1 });
        expect(context.scale).toHaveBeenLastCalledWith(1, 1);
        drawGlassSwitch(context, {
            checked: false,
            gradient,
        });
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            5,
            context,
            expect.not.objectContaining({ gradient }),
        );
        expect(drawGlassButton).toHaveBeenLastCalledWith(
            context,
            expect.objectContaining({
                width: 18,
                height: 18,
            }),
        );
    });

    it('uses the switch theme as a transparent-to-opaque track gradient by default', () => {
        const context = {
            canvas: {},
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({ '--canvas-ui-switch-on': '#2468ac' });
        drawGlassSwitch(context, { checked: true });
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            1,
            context,
            expect.objectContaining({
                gradient: { from: '#2468ac00', to: '#2468ac' },
            }),
        );
        expect(drawGlassButton).not.toHaveBeenNthCalledWith(
            2,
            context,
            expect.objectContaining({ gradient: expect.anything() }),
        );
        drawGlassSwitch(context, { checked: false });
        expect(drawGlassButton).not.toHaveBeenNthCalledWith(
            3,
            context,
            expect.objectContaining({ gradient: expect.anything() }),
        );
        setWorkerThemeColors({ '--canvas-ui-switch-on': '#722ed1' });
        drawGlassSwitch(context, { checked: true });
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            5,
            context,
            expect.objectContaining({
                gradient: { from: '#722ed100', to: '#722ed1' },
            }),
        );
    });
});
