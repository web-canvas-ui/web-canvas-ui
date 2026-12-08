import { describe, expect, it, vi } from 'vitest';
import {
    prepareGlassSurface,
    refractBackdrop,
    refractCoordinate,
} from '../glass-components/GlassButton/logic';

describe('GlassButton backdrop lens', () => {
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
});
