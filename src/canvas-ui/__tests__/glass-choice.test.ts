import { afterEach, describe, expect, it, vi } from 'vitest';
import { setWorkerThemeColors } from '../components/draw-utils';
import { drawGlassRadio, drawGlassCheckbox } from '../glass-components/GlassChoice';
import { drawGlassButton } from '../glass-components/GlassButton';
import { drawGlassTabs } from '../glass-components/GlassTabs';
import { drawChoiceGroup } from '../components/ChoiceGroup';
import { drawIcon } from '../components/Icon';

vi.mock('../glass-components/GlassButton', () => ({ drawGlassButton: vi.fn() }));
vi.mock('../components/Icon', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../components/Icon')>()),
    drawIcon: vi.fn(),
}));

afterEach(() => {
    setWorkerThemeColors({});
    vi.clearAllMocks();
});

describe('glass choice drawing', () => {
    it.each(['radio', 'checkbox'] as const)(
        'centers %s labels against the control in both styles and orientations',
        (kind) => {
            const context = {
                canvas: {},
                save: vi.fn(),
                restore: vi.fn(),
                translate: vi.fn(),
                scale: vi.fn(),
                beginPath: vi.fn(),
                roundRect: vi.fn(),
                arc: vi.fn(),
                moveTo: vi.fn(),
                lineTo: vi.fn(),
                fill: vi.fn(),
                stroke: vi.fn(),
                fillText: vi.fn(),
                measureText: vi.fn(() => ({
                    width: 10,
                    actualBoundingBoxAscent: 6,
                    actualBoundingBoxDescent: 2,
                })),
            } as unknown as CanvasRenderingContext2D;
            const props = { options: ['A', 'B'], direction: 'vertical' as const };

            drawChoiceGroup(context, props, kind);
            expect(context.fillText).toHaveBeenNthCalledWith(1, 'A', 23, 16);
            expect(context.fillText).toHaveBeenNthCalledWith(2, 'B', 23, 56);
            vi.mocked(context.fillText).mockClear();
            if (kind === 'radio') drawGlassRadio(context, props);
            else drawGlassCheckbox(context, props);
            expect(context.fillText).toHaveBeenNthCalledWith(1, 'A', 23, 16);
            expect(context.fillText).toHaveBeenNthCalledWith(2, 'B', 23, 56);

            vi.mocked(context.fillText).mockClear();
            drawChoiceGroup(context, { options: ['A', 'B'] }, kind);
            expect(context.fillText).toHaveBeenNthCalledWith(1, 'A', 23, 16);
            expect(context.fillText).toHaveBeenNthCalledWith(2, 'B', expect.any(Number), 16);
            vi.mocked(context.fillText).mockClear();
            if (kind === 'radio') drawGlassRadio(context, { options: ['A', 'B'] });
            else drawGlassCheckbox(context, { options: ['A', 'B'] });
            expect(context.fillText).toHaveBeenNthCalledWith(1, 'A', 23, 16);
            expect(context.fillText).toHaveBeenNthCalledWith(2, 'B', expect.any(Number), 16);

            context.measureText = vi.fn(() => ({ width: 10 }) as TextMetrics);
            vi.mocked(context.fillText).mockClear();
            drawChoiceGroup(context, { options: ['A'] }, kind);
            expect(context.fillText).toHaveBeenCalledWith('A', 23, 14);
        },
    );

    it('centers glass tab glyphs', () => {
        const context = {
            canvas: {},
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({
                width: 10,
                actualBoundingBoxAscent: 6,
                actualBoundingBoxDescent: 2,
            })),
        } as unknown as CanvasRenderingContext2D;
        drawGlassTabs(context, { options: ['A', 'B'], value: 'A' });
        expect(context.fillText).toHaveBeenNthCalledWith(1, 'A', 48, 24);
        expect(context.fillText).toHaveBeenNthCalledWith(2, 'B', 144, 24);
        expect(context.font).toMatch(/^12px /);
    });

    it('honors explicit glass tab height and font size', () => {
        const context = {
            canvas: {},
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({ width: 10 })),
        } as unknown as CanvasRenderingContext2D;
        drawGlassTabs(context, { options: ['A'], height: 60, fontSize: 18, fontWeight: 'bold' });
        expect(drawGlassButton).toHaveBeenCalledWith(
            context,
            expect.objectContaining({ height: 60 }),
        );
        expect(context.font).toMatch(/^bold 18px /);
        expect(context.fillText).toHaveBeenCalledWith('A', 48, 30);
    });

    it('places glass tab icons above labels and uses the corresponding selection colors', () => {
        const context = {
            canvas: {},
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({ width: 10 })),
        } as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({
            '--canvas-ui-text-color': '#111111',
            '--canvas-ui-choice-disabled': '#999999',
        });
        drawGlassTabs(context, {
            options: [
                { label: 'A', value: 'A', icon: 'home' },
                { label: 'B', value: 'B', icon: 'user', disabled: true },
                'C',
            ],
            value: 'A',
            activeColor: '#abcdef',
        });
        expect(drawIcon).toHaveBeenNthCalledWith(1, context, {
            name: 'home',
            size: 16,
            color: '#abcdef',
        });
        expect(drawIcon).toHaveBeenNthCalledWith(2, context, {
            name: 'user',
            size: 16,
            color: '#999999',
        });
        expect(context.translate).toHaveBeenCalledWith(40, 7);
        expect(context.fillText).toHaveBeenNthCalledWith(1, 'A', 48, 31);
        expect(context.fillText).toHaveBeenNthCalledWith(3, 'C', 240, 22);
    });

    it('uses the theme or custom active color only for the selected enabled glass tab', () => {
        const colors: string[] = [];
        const target = {
            canvas: {},
            fillStyle: '',
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            fillText: vi.fn(() => colors.push(target.fillStyle)),
            measureText: vi.fn(() => ({ width: 10 })),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        const options = ['A', 'B', { label: 'C', value: 'C', disabled: true }];
        setWorkerThemeColors({
            '--canvas-ui-text-color': '#111111',
            '--canvas-ui-tabs-active-color': '#123456',
            '--canvas-ui-choice-disabled': '#999999',
        });

        drawGlassTabs(context, { options, value: 'A' });
        expect(colors.splice(0)).toEqual(['#123456', '#111111', '#999999']);
        drawGlassTabs(context, { options, value: 'B', activeColor: '#abcdef' });
        expect(colors.splice(0)).toEqual(['#111111', '#abcdef', '#999999']);
        drawGlassTabs(context, { options, value: 'C', activeColor: '#abcdef' });
        expect(colors.splice(0)).toEqual(['#111111', '#111111', '#999999']);

        setWorkerThemeColors({ '--canvas-ui-tabs-active-color': '#654321' });
        drawGlassTabs(context, { options, value: 'A' });
        expect(colors[0]).toBe('#654321');
    });

    it('draws a glass background with the gradient, separate from the selected lens', () => {
        const context = {
            canvas: {},
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            stroke: vi.fn(),
            translate: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({ width: 10 })),
        } as unknown as CanvasRenderingContext2D;
        const gradient = { from: '#ff000080', to: '#0000ff80' };
        drawGlassTabs(context, { options: ['A', 'B'], value: 'A', frosted: true, gradient });
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            1,
            context,
            expect.objectContaining({
                width: 192,
                height: 44,
                frosted: true,
                gradient,
            }),
        );
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            2,
            context,
            expect.objectContaining({
                _subtleSurface: true,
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
        drawGlassTabs(context, {
            options: ['A', 'B'],
            value: 'A',
            _glassDragPosition: 0.5,
            _hoverProgress: 0.8,
            _hoverVelocity: 0.2,
        });
        expect(drawGlassButton).toHaveBeenNthCalledWith(
            4,
            context,
            expect.objectContaining({
                _hoverProgress: 0.8,
                _hoverVelocity: 0.2,
            }),
        );
        expect(drawGlassButton).not.toHaveBeenNthCalledWith(
            4,
            context,
            expect.objectContaining({ _externalHoverTransform: true }),
        );
    });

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
            measureText: vi.fn(() => ({ width: 10 })),
            fill: vi.fn(() => fills.push(target.fillStyle)),
            stroke: vi.fn(() => strokes.push(target.strokeStyle)),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({ '--canvas-ui-choice-active': '#2468ac' });
        const props = {
            options: ['A', { label: 'B', value: 'B', disabled: true }],
            _glassHoverIndex: 0,
            _hoverProgress: 0.6,
            frosted: true,
            gradient: { from: '#ff000080', to: '#0000ff80' },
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
                frosted: true,
                gradient: { from: '#ff000080', to: '#0000ff80' },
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
                measureText: vi.fn(() => ({ width: 10 })),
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
