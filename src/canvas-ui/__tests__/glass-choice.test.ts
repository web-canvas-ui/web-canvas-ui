import { afterEach, describe, expect, it, vi } from 'vitest';
import { setWorkerThemeColors } from '../components/draw-utils';
import { drawGlassRadio, drawGlassCheckbox } from '../glass-components/GlassChoice';
import { drawGlassButton } from '../glass-components/GlassButton';

vi.mock('../glass-components/GlassButton', () => ({ drawGlassButton: vi.fn() }));

afterEach(() => {
    setWorkerThemeColors({});
    vi.clearAllMocks();
});

describe('glass choice drawing', () => {
    it.each([
        ['radio', 8],
        ['checkbox', 3],
    ] as const)('draws %s selections and per-option hover with glass surfaces', (kind, radius) => {
        const fills: string[] = [];
        const strokes: string[] = [];
        const target = {
            canvas: {},
            fillStyle: '',
            strokeStyle: '',
            font: '',
            textBaseline: '',
            lineWidth: 0,
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            beginPath: vi.fn(),
            arc: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            fillText: vi.fn(),
            fill: vi.fn(() => fills.push(target.fillStyle)),
            stroke: vi.fn(() => strokes.push(target.strokeStyle)),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({ '--canvas-ui-choice-active': '#2468ac' });
        const props = {
            options: ['A', { label: 'B', value: 'B', disabled: true }],
            _glassHoverIndex: 0,
            _hoverProgress: 0.6,
        };
        if (kind === 'radio') drawGlassRadio(context, { ...props, value: 'A' });
        else drawGlassCheckbox(context, { ...props, value: ['A'] });
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            1,
            context,
            expect.objectContaining({
                borderRadius: radius,
                _hoverProgress: 0.6,
                _externalHoverTransform: true,
            }),
        );
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            2,
            context,
            expect.objectContaining({
                disabled: true,
                _hoverProgress: 0,
            }),
        );
        expect([...fills, ...strokes]).toContain('#2468ac');
        expect(target.translate).toHaveBeenNthCalledWith(1, 9, 14);
        expect(target.translate).toHaveBeenNthCalledWith(2, -8, -8);
        expect(target.scale).toHaveBeenNthCalledWith(1, 1.108, 1.108);
        expect(target.scale).toHaveBeenNthCalledWith(2, 1, 1);
        const mark = kind === 'radio' ? target.arc : target.stroke;
        expect(mark.mock.invocationCallOrder[0]).toBeLessThan(
            target.restore.mock.invocationCallOrder[0],
        );
        expect(context.fillText).toHaveBeenCalledTimes(2);
        expect(target.save).toHaveBeenCalledTimes(3);
        expect(target.restore).toHaveBeenCalledTimes(3);
        expect(target.restore.mock.invocationCallOrder[1]).toBeLessThan(
            target.fillText.mock.invocationCallOrder[1],
        );
    });

    it.each(['radio', 'checkbox'] as const)(
        'uses the disabled theme color for disabled selected %s marks',
        (kind) => {
            const colors: string[] = [];
            const target = {
                canvas: {},
                fillStyle: '',
                strokeStyle: '',
                save: vi.fn(),
                restore: vi.fn(),
                translate: vi.fn(),
                scale: vi.fn(),
                beginPath: vi.fn(),
                arc: vi.fn(),
                moveTo: vi.fn(),
                lineTo: vi.fn(),
                fillText: vi.fn(),
                fill: vi.fn(() => colors.push(target.fillStyle)),
                stroke: vi.fn(() => colors.push(target.strokeStyle)),
            };
            const context = target as unknown as CanvasRenderingContext2D;
            setWorkerThemeColors({
                '--canvas-ui-choice-active': '#2468ac',
                '--canvas-ui-choice-disabled': '#888888',
            });
            if (kind === 'radio')
                drawGlassRadio(context, { options: ['A'], value: 'A', disabled: true });
            else drawGlassCheckbox(context, { options: ['A'], value: ['A'], disabled: true });
            expect(colors).toContain('#888888');
            expect(colors).not.toContain('#2468ac');
        },
    );
});
