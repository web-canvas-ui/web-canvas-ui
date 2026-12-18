import { describe, expect, it, vi } from 'vitest';
import { drawTabs } from '../components/Tabs/tabs';

describe('Tabs indicator width', () => {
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
