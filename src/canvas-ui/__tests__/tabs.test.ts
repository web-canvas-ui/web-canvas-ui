import { describe, expect, it, vi } from 'vitest';
import { drawTabs } from '../components/Tabs/tabs';
import { drawIcon } from '../components/Icon';

vi.mock('../components/Icon', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../components/Icon')>()),
    drawIcon: vi.fn(),
}));

describe('Tabs indicator width', () => {
    it('draws icons to the left of tab labels without moving labels without icons', () => {
        const context = {
            canvas: {},
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn(() => ({ width: 20 })),
        } as unknown as CanvasRenderingContext2D;
        drawTabs(context, {
            width: 200,
            height: 100,
            activeColor: '#abcdef',
            _tabItems: [{ title: 'First', icon: 'home', selected: true }, { title: 'Second' }],
        });
        expect(drawIcon).toHaveBeenCalledWith(context, {
            name: 'home',
            size: 16,
            color: '#abcdef',
        });
        expect(context.translate).toHaveBeenCalledWith(28, 12);
        expect(context.fillText).toHaveBeenNthCalledWith(1, 'First', 62, 20);
        expect(context.fillText).toHaveBeenNthCalledWith(2, 'Second', 150, 20);
    });

    it('centers each icon and its fitted label together for different text widths', () => {
        const context = {
            canvas: {},
            save: vi.fn(),
            restore: vi.fn(),
            translate: vi.fn(),
            fillRect: vi.fn(),
            fillText: vi.fn(),
            measureText: (text: string) => ({ width: text.length * 10 }),
        } as unknown as CanvasRenderingContext2D;
        drawTabs(context, {
            width: 200,
            height: 100,
            _tabItems: [
                { title: 'A', icon: 'home' },
                { title: 'Long label', icon: 'user' },
            ],
        });
        expect(context.translate).toHaveBeenNthCalledWith(1, 33, 12);
        const secondText = vi.mocked(context.fillText).mock.calls[1][0];
        const secondIconX = vi.mocked(context.translate).mock.calls[1][0];
        const textWidth = secondText.length * 10;
        expect(secondText).toContain('…');
        expect(secondIconX + 16 + 8 + textWidth / 2).toBe(162);
        expect(secondIconX + (16 + 8 + textWidth) / 2).toBe(150);
    });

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
