import { describe, expect, it, vi } from 'vitest';
import {
    prepareGlassSurface,
    refractBackdrop,
    refractCoordinate,
} from '../glass-components/GlassButton/logic';
import { drawGlassButton } from '../glass-components/GlassButton';

describe('GlassButton backdrop lens', () => {
    it('centers button text and retains its pressed offset', () => {
        const gradient = { addColorStop: vi.fn() };
        const layer = {
            setTransform: vi.fn(),
            clearRect: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            clip: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            stroke: vi.fn(),
            measureText: vi.fn(() => ({
                width: 40,
                actualBoundingBoxAscent: 6,
                actualBoundingBoxDescent: 2,
            })),
            createLinearGradient: () => gradient,
            createRadialGradient: () => gradient,
        };
        const context = {
            canvas: {
                width: 0,
                height: 0,
                ownerDocument: {
                    createElement: () => ({ width: 1, height: 1, getContext: () => layer }),
                },
            },
            getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D;

        drawGlassButton(context, { text: 'Button', width: 120, height: 40 });
        expect(layer.fillText).toHaveBeenLastCalledWith('Button', 60, 22);
        drawGlassButton(context, { text: 'Button', width: 120, height: 40, pressed: true });
        expect(layer.fillText).toHaveBeenLastCalledWith('Button', 60, 23);
        layer.measureText.mockReturnValue({
            width: 40,
            actualBoundingBoxAscent: NaN,
            actualBoundingBoxDescent: NaN,
        });
        drawGlassButton(context, { text: 'Button', width: 120, height: 40 });
        expect(layer.fillText).toHaveBeenLastCalledWith('Button', 60, 20);
    });

    it('removes dark edges and outer shadows from frosted glass surfaces', () => {
        const colors: string[] = [];
        const shadowAtDraw: Array<{ color: string; blur: number }> = [];
        const gradient = { addColorStop: (_offset: number, color: string) => colors.push(color) };
        const layer = {
            setTransform: vi.fn(),
            clearRect: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            clip: vi.fn(),
            fillRect: vi.fn(),
            stroke: vi.fn(),
            createLinearGradient: () => gradient,
            createRadialGradient: () => gradient,
        };
        const target = {
            canvas: {
                width: 0,
                height: 0,
                ownerDocument: {
                    createElement: () => ({ width: 1, height: 1, getContext: () => layer }),
                },
            },
            shadowColor: '',
            shadowBlur: 0,
            getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            drawImage: vi.fn(() =>
                shadowAtDraw.push({ color: target.shadowColor, blur: target.shadowBlur }),
            ),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        drawGlassButton(context, { width: 120, height: 40 });
        expect(colors).toContain('rgba(15, 23, 42, 0.12)');
        expect(colors).toContain('rgba(30, 41, 59, 0.16)');
        expect(shadowAtDraw[0]).toEqual({ color: 'rgba(15, 23, 42, 0.2)', blur: 10 });

        colors.length = 0;
        drawGlassButton(context, { width: 120, height: 40, frosted: true });
        expect(colors).not.toContain('rgba(15, 23, 42, 0.12)');
        expect(colors).not.toContain('rgba(15, 23, 42, 0.045)');
        expect(colors).not.toContain('rgba(30, 41, 59, 0.16)');
        expect(colors).toContain('rgba(255, 255, 255, 0.98)');
        expect(shadowAtDraw[1]).toEqual({ color: 'rgba(0, 0, 0, 0)', blur: 0 });

        colors.length = 0;
        drawGlassButton(context, { width: 120, height: 10, frosted: true, _subtleSurface: true });
        expect(colors).not.toContain('rgba(30, 41, 59, 0.12)');
        expect(colors).toContain('rgba(255, 255, 255, 0.5)');
        expect(shadowAtDraw[2]).toEqual({ color: 'rgba(0, 0, 0, 0)', blur: 0 });
    });

    it('keeps circular glass surfaces round while preserving button hover deformation', () => {
        const gradient = { addColorStop: vi.fn() };
        const scale = vi.fn();
        const layer = {
            setTransform: vi.fn(),
            clearRect: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            clip: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            stroke: vi.fn(),
            createLinearGradient: () => gradient,
            createRadialGradient: () => gradient,
        };
        const context = {
            canvas: {
                width: 0,
                height: 0,
                ownerDocument: {
                    createElement: () => ({ width: 1, height: 1, getContext: () => layer }),
                },
            },
            getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            scale,
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            drawImage: vi.fn(),
        } as unknown as CanvasRenderingContext2D;

        drawGlassButton(context, { width: 16, height: 16, _hoverProgress: 1 });
        expect(context.scale).toHaveBeenLastCalledWith(1.18, 1.18);
        drawGlassButton(context, { width: 120, height: 40, _hoverProgress: 1 });
        expect(context.scale).toHaveBeenLastCalledWith(1.08, 1.18);
        const scales = scale.mock.calls.length;
        drawGlassButton(context, {
            width: 120,
            height: 40,
            _externalHoverTransform: true,
            _hoverProgress: 1,
        });
        expect(scale).toHaveBeenCalledTimes(scales);
        drawGlassButton(context, {
            width: 120,
            height: 40,
            _externalHoverTransform: true,
            pressed: true,
        });
        expect(scale).toHaveBeenLastCalledWith(1.045, 1.045);
    });

    it('supersamples the transformed button and reuses a bounded surface across size changes', () => {
        const target = { setTransform: vi.fn(), clearRect: vi.fn() };
        const createElement = vi.fn(() => ({
            width: 1,
            height: 1,
            getContext: () => target,
        }));
        const transform = { a: 2, b: 0, c: 0, d: 2 };
        const context = {
            canvas: { ownerDocument: { createElement } },
            getTransform: () => transform,
        } as unknown as CanvasRenderingContext2D;

        const first = prepareGlassSurface(context, 120, 40);
        expect(first).toMatchObject({ width: 480, height: 160 });
        expect(target.setTransform).toHaveBeenLastCalledWith(4, 0, 0, 4, 0, 0);
        prepareGlassSurface(context, 20, 10);
        expect(target.clearRect).toHaveBeenLastCalledWith(0, 0, 480, 160);
        prepareGlassSurface(context, 20, 10);
        expect(target.clearRect).toHaveBeenLastCalledWith(0, 0, 80, 40);
        const wide = prepareGlassSurface(context, 1000, 250);
        expect(wide.canvas).toBe(first.canvas);
        expect(wide.canvas.width * wide.canvas.height).toBeLessThanOrEqual(4_000_000);
        const tall = prepareGlassSurface(context, 250, 1000);
        expect(tall.canvas).toBe(first.canvas);
        expect(tall.canvas.width * tall.canvas.height).toBeLessThanOrEqual(4_000_000);
        const extreme = prepareGlassSurface(context, 1_000_000, 1);
        expect(extreme.width).toBeLessThanOrEqual(8192);
        expect(extreme.canvas.width * extreme.canvas.height).toBeLessThanOrEqual(4_000_000);
        expect(createElement).toHaveBeenCalledTimes(1);
    });

    it('clears previously used backdrop regions when the next glass surface is smaller', () => {
        const targets: Array<{ clearRect: ReturnType<typeof vi.fn> }> = [];
        const createElement = vi.fn(() => {
            const target = { setTransform: vi.fn(), clearRect: vi.fn(), drawImage: vi.fn() };
            targets.push(target);
            return { width: 1, height: 1, getContext: () => target };
        });
        const context = {
            canvas: { width: 600, height: 400, ownerDocument: { createElement } },
            getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 100, f: 100 }),
        } as unknown as CanvasRenderingContext2D;

        refractBackdrop(context, 120, 40, false);
        for (const target of targets) target.clearRect.mockClear();
        refractBackdrop(context, 16, 16, false, 1);
        for (const target of targets) {
            expect(target.clearRect).toHaveBeenCalledWith(0, 0, 120, 40);
        }
    });

    it('magnifies the rim by more than 2x while preserving the center and sample ordering', () => {
        const sample = (position: number) => refractCoordinate(position, 120, false);
        expect(sample(60)).toBe(60);
        expect(sample(60) - sample(59)).toBeCloseTo(1, 5);
        expect(1 / (sample(1) - sample(0))).toBeGreaterThan(2);
        let previous = sample(0);
        for (let position = 0.5; position <= 120; position += 0.5) {
            const current = sample(position);
            expect(current).toBeGreaterThan(previous);
            expect(current).toBeLessThan(120);
            previous = current;
        }
        const pressedMagnification =
            1 / (refractCoordinate(1, 120, true) - refractCoordinate(0, 120, true));
        expect(pressedMagnification).toBeLessThan(1 / (sample(1) - sample(0)));

        const hoveredSample = (position: number) => refractCoordinate(position, 120, false, true);
        const hoveredMagnification = 1 / (hoveredSample(1) - hoveredSample(0));
        expect(hoveredMagnification).toBeGreaterThan(1 / (sample(1) - sample(0)));
        previous = hoveredSample(0);
        for (let position = 0.5; position <= 120; position += 0.5) {
            const current = hoveredSample(position);
            expect(current).toBeGreaterThan(previous);
            expect(current).toBeLessThan(120);
            previous = current;
        }
    });

    it('captures the current transformed background on each draw and reuses bounded surfaces', () => {
        const targets: Array<{
            setTransform: ReturnType<typeof vi.fn>;
            drawImage: ReturnType<typeof vi.fn>;
        }> = [];
        const createElement = vi.fn(() => {
            const target = { setTransform: vi.fn(), clearRect: vi.fn(), drawImage: vi.fn() };
            targets.push(target);
            return { width: 1, height: 1, getContext: () => target };
        });
        const canvas = { width: 600, height: 400, ownerDocument: { createElement } };
        const context = {
            canvas,
            getTransform: () => ({ a: 0, b: 2, c: -2, d: 0, e: 100, f: 10 }),
        } as unknown as CanvasRenderingContext2D;
        const first = refractBackdrop(context, 120, 40, false);
        expect(first).toMatchObject({ width: 240, height: 80 });
        expect(targets[0].setTransform.mock.calls[1]).toEqual([0, -1, 1, 0, -10, 100]);
        expect(targets[0].drawImage.mock.calls[0][0]).toBe(canvas);
        const columns = targets[1].drawImage.mock.calls;
        const center = columns.find((call) => call[5] <= 120 && call[5] + call[7] > 120)!;
        expect(columns[0][2]).toBeGreaterThan(0);
        expect(columns[0][4]).toBeLessThan(80);
        expect(center[2]).toBe(0);
        expect(center[4]).toBe(80);
        expect(columns[0][7]).toBeLessThan(center[7]);
        expect(columns.reduce((sum, strip) => sum + strip[7], 0)).toBe(240);
        expect(
            targets[0].drawImage.mock.calls.length + targets[1].drawImage.mock.calls.length,
        ).toBeLessThanOrEqual(97);
        const captures = targets[0].drawImage.mock.calls.filter(
            ([source]) => source === canvas,
        ).length;
        const second = refractBackdrop(context, 120, 40, true);
        expect(second?.canvas).toBe(first?.canvas);
        expect(createElement).toHaveBeenCalledTimes(2);
        expect(
            targets[0].drawImage.mock.calls.filter(([source]) => source === canvas),
        ).toHaveLength(captures + 1);
    });

    it('reduces refraction slice submissions during motion', () => {
        const targets: Array<{ drawImage: ReturnType<typeof vi.fn> }> = [];
        const createElement = vi.fn(() => {
            const target = { setTransform: vi.fn(), clearRect: vi.fn(), drawImage: vi.fn() };
            targets.push(target);
            return { width: 1, height: 1, getContext: () => target };
        });
        const context = {
            canvas: {
                width: 600,
                height: 400,
                ownerDocument: { createElement },
            },
            getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 100, f: 100 }),
        } as unknown as CanvasRenderingContext2D;
        refractBackdrop(context, 240, 80, false, 0, true);
        expect(
            targets[0].drawImage.mock.calls.length + targets[1].drawImage.mock.calls.length,
        ).toBeLessThanOrEqual(41);
    });

    it('captures the transformed background without the refraction passes in frosted mode', () => {
        const targets: Array<{ drawImage: ReturnType<typeof vi.fn> }> = [];
        const context = {
            canvas: {
                width: 600,
                height: 400,
                ownerDocument: {
                    createElement: () => {
                        const target = {
                            setTransform: vi.fn(),
                            clearRect: vi.fn(),
                            drawImage: vi.fn(),
                        };
                        targets.push(target);
                        return { width: 1, height: 1, getContext: () => target };
                    },
                },
            },
            getTransform: () => ({ a: 0, b: 2, c: -2, d: 0, e: 100, f: 10 }),
        } as unknown as CanvasRenderingContext2D;
        const result = refractBackdrop(context, 120, 40, false, 0, false, true);
        expect(result).toMatchObject({ width: 240, height: 80 });
        expect(targets[0].drawImage).toHaveBeenCalledOnce();
        expect(targets[0].drawImage.mock.calls[0][0]).toBe(context.canvas);
        expect(targets[1].drawImage).not.toHaveBeenCalled();
    });
});
