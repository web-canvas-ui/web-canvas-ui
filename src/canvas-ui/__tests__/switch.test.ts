import { afterEach, describe, expect, it, vi } from 'vitest';
import { setWorkerThemeColors } from '../components/draw-utils';
import { drawSwitch, validateSwitchIcons, validateSwitchText } from '../components/Switch/switch';

afterEach(() => setWorkerThemeColors({}));

describe('Switch text', () => {
    it('draws the current label in the track and clips it to the available space', () => {
        const labels: { text: string; color: string }[] = [];
        const target = {
            canvas: {},
            fillStyle: '',
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            arc: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            measureText: vi.fn(() => ({
                actualBoundingBoxAscent: 8,
                actualBoundingBoxDescent: 2,
            })),
            fillText: vi.fn((text: string) => labels.push({ text, color: target.fillStyle })),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        setWorkerThemeColors({
            '--canvas-ui-button-color': '#fefefe',
            '--canvas-ui-text-color': '#112233',
        });
        drawSwitch(context, { checked: true, onText: '开启', offText: '关闭' });
        expect(context.rect).toHaveBeenLastCalledWith(2, 0, 16, 24);
        expect(context.fillText).toHaveBeenLastCalledWith('开启', 10, 15);
        drawSwitch(context, { checked: false, onText: '开启', offText: '关闭' });
        expect(context.rect).toHaveBeenLastCalledWith(26, 0, 16, 24);
        expect(context.fillText).toHaveBeenLastCalledWith('关闭', 34, 15);
        expect(labels).toEqual([
            { text: '开启', color: '#fefefe' },
            { text: '关闭', color: '#112233' },
        ]);
        expect(context.clip).toHaveBeenCalledTimes(2);
    });

    it('leaves switches without labels unchanged and rejects invalid text', () => {
        const context = {
            canvas: {},
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            arc: vi.fn(),
            fillText: vi.fn(),
        } as unknown as CanvasRenderingContext2D;
        drawSwitch(context, {});
        drawSwitch(context, { width: 20, onText: 'on', checked: true });
        expect(context.fillText).not.toHaveBeenCalled();
        expect(() => validateSwitchText(null, undefined)).toThrow('Switch onText');
        expect(() => validateSwitchText(undefined, 1)).toThrow('Switch offText');
    });

    it('shows the selected state icon instead of its text and validates icon names', () => {
        const target = {
            canvas: {},
            beginPath: vi.fn(),
            roundRect: vi.fn(),
            fill: vi.fn(),
            arc: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            translate: vi.fn(),
            scale: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            stroke: vi.fn(),
            fillText: vi.fn(),
        };
        const context = target as unknown as CanvasRenderingContext2D;
        const labels = {
            onText: '开',
            offText: '关',
            onIcon: 'check' as const,
            offIcon: 'close' as const,
        };
        drawSwitch(context, { ...labels, checked: true });
        expect(target.translate).toHaveBeenCalledWith(3, 5);
        expect(target.stroke).toHaveBeenCalled();
        drawSwitch(context, { ...labels, checked: false });
        expect(target.translate).toHaveBeenCalledWith(27, 5);
        expect(target.fillText).not.toHaveBeenCalled();
        expect(() => validateSwitchIcons('missing', undefined)).toThrow('Switch onIcon');
        expect(() => validateSwitchIcons(undefined, null)).toThrow('Switch offIcon');
    });
});
