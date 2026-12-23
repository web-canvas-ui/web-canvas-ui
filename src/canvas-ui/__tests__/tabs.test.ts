import { describe, expect, it, vi } from 'vitest';
import { drawTabs } from '../components/Tabs/tabs';

describe('Tabs indicator width', () => {
    it('centers selected and unselected tab glyphs, falling back without ink metrics', () => {
        const measureText = vi.fn(() => ({
            width: 20,
            actualBoundingBoxAscent: 6,
            actualBoundingBoxDescent: 2,
        }));
        const context = {
            fillRect: vi.fn(),
            fillText: vi.fn(),
            measureText,
        } as unknown as CanvasRenderingContext2D;
        const props = {
            width: 200,
            height: 100,
            _tabItems: [{ title: 'First', selected: true }, { title: 'Second' }],
        };
        drawTabs(context, props);
        expect(context.fillText).toHaveBeenNthCalledWith(1, 'First', 50, 22);
        expect(context.fillText).toHaveBeenNthCalledWith(2, 'Second', 150, 22);
        measureText.mockReturnValue({
            width: 20,
            actualBoundingBoxAscent: NaN,
            actualBoundingBoxDescent: NaN,
        });
        drawTabs(context, props);
        expect(context.fillText).toHaveBeenLastCalledWith('Second', 150, 20);
    });

    it('keeps the existing full-tab indicator as the default', () => {
        const context = {
            fillRect: vi.fn(),
            fillText: vi.fn(),
            measureText: (text: string) => ({ width: text.length * 8 }),
        } as unknown as CanvasRenderingContext2D;

        drawTabs(context, {
            width: 200,
            height: 100,
            _tabItems: [{ title: 'First', selected: true }, { title: 'Second' }],
        });

        expect(context.fillRect).toHaveBeenLastCalledWith(0, 38, 100, 2);
    });

    it('centers a configured indicator under the selected tab', () => {
        const context = {
            fillRect: vi.fn(),
            fillText: vi.fn(),
            measureText: (text: string) => ({ width: text.length * 8 }),
        } as unknown as CanvasRenderingContext2D;

        drawTabs(context, {
            width: 200,
            height: 100,
            indicatorWidth: 40,
            _tabItems: [{ title: 'First' }, { title: 'Second', selected: true }],
        });

        expect(context.fillRect).toHaveBeenLastCalledWith(130, 38, 40, 2);
    });

    it('keeps the configured width within the selected tab', () => {
        const context = {
            fillRect: vi.fn(),
            fillText: vi.fn(),
            measureText: (text: string) => ({ width: text.length * 8 }),
        } as unknown as CanvasRenderingContext2D;

        drawTabs(context, {
            width: 200,
            height: 100,
            indicatorWidth: 120,
            _tabItems: [{ title: 'First', selected: true }, { title: 'Second' }],
        });

        expect(context.fillRect).toHaveBeenLastCalledWith(0, 38, 100, 2);
    });
});
