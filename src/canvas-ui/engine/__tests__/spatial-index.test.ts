import { describe, expect, it } from 'vitest';
import { SpatialIndex, transformBounds } from '../spatial-index';

describe('spatial index', () => {
    it('finds only overlapping entries across quadrant boundaries', () => {
        const entries = Array.from({ length: 10_000 }, (_, i) => {
            const x = (i % 100) * 20;
            const y = Math.floor(i / 100) * 20;
            return { bounds: { left: x, top: y, right: x + 10, bottom: y + 10 }, value: i };
        });
        entries.push({ bounds: { left: 0, top: 0, right: 2000, bottom: 2000 }, value: -1 });
        const index = new SpatialIndex(entries);
        expect(index.queryPoint(410, 610).sort((a, b) => a - b)).toEqual([-1, 3020]);
        expect(index.queryPoint(415, 615)).toEqual([-1]);
        expect(index.queryPoint(-1, -1)).toEqual([]);
    });

    it('encloses rotated and reflected rectangles', () => {
        const bounds = transformBounds([0, 1, 1, 0, 20, 30], 0, 0, 10, 20);
        expect(bounds).not.toBeNull();
        expect(bounds!.left).toBeLessThanOrEqual(20);
        expect(bounds!.right).toBeGreaterThanOrEqual(40);
        expect(bounds!.top).toBeLessThanOrEqual(30);
        expect(bounds!.bottom).toBeGreaterThanOrEqual(40);
    });
});
