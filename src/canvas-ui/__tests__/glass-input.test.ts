import { describe, expect, it, vi } from 'vitest';
import { drawGlassInput } from '../glass-components/GlassInput';
import { drawGlassButton } from '../glass-components/GlassButton';
import { drawInput } from '../components/Input';

vi.mock('../glass-components/GlassButton', () => ({ drawGlassButton: vi.fn() }));
vi.mock('../components/Input', async (importOriginal) => {
    const original = await importOriginal<typeof import('../components/Input')>();
    return { ...original, drawInput: vi.fn() };
});

describe('GlassInput drawing', () => {
    it('draws a stationary glass surface and reuses input text and caret drawing', () => {
        const context = {} as CanvasRenderingContext2D;
        drawGlassInput(context, {
            width: 240,
            value: 'hello',
            focused: true,
            cursorPos: 3,
            _scrollLeft: 5,
            clearable: true,
            frosted: true,
            gradient: { from: '#ff000080', to: '#0000ff80' },
        });
        expect(drawGlassButton).toHaveBeenCalledWith(
            context,
            expect.objectContaining({
                width: 240,
                text: '',
                frosted: true,
                gradient: { from: '#ff000080', to: '#0000ff80' },
            }),
        );
        expect(vi.mocked(drawGlassButton).mock.calls[0][1].height).toBeCloseTo(34.9);
        expect(drawInput).toHaveBeenCalledWith(
            context,
            expect.objectContaining({
                value: 'hello',
                focused: true,
                cursorPos: 3,
                _scrollLeft: 5,
                clearable: true,
                _transparentSurface: true,
            }),
        );
    });

    it('uses a glass highlight unless one is explicitly provided', () => {
        const context = {} as CanvasRenderingContext2D;
        drawGlassInput(context, { focused: true });
        drawGlassInput(context, { focused: true, focusBorderColor: '#00ff00' });

        expect(vi.mocked(drawInput).mock.calls.at(-2)?.[1]).toMatchObject({
            focused: true,
            focusBorderColor: 'rgba(255, 255, 255, 0.85)',
        });
        expect(vi.mocked(drawInput).mock.calls.at(-1)?.[1]).toMatchObject({
            focused: true,
            focusBorderColor: '#00ff00',
        });
    });
});
