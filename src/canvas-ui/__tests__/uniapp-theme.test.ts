import { afterEach, describe, expect, it, vi } from 'vitest';
import { setCanvasThemeColors, setThemeCanvasSource, themeColor } from '../components/draw-utils';
import { resolveUniThemePalette, subscribeUniThemeChange } from '../uniapp/theme';

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('uni-app theme resolution', () => {
    it('resolves explicit class strings, Vue class objects, and theme-light overrides', () => {
        vi.stubGlobal('uni', { getAppBaseInfo: () => ({ hostTheme: 'dark' }) });

        const darkPurple = resolveUniThemePalette(['theme-purple', { dark: true }]);
        expect(darkPurple['--canvas-ui-choice-color']).toBe('#e6e6e6');
        expect(darkPurple['--canvas-ui-choice-active']).toBe('#8e58da');

        const forcedLight = resolveUniThemePalette('theme-light theme-green');
        expect(forcedLight['--canvas-ui-choice-color']).toBe('#333333');
        expect(forcedLight['--canvas-ui-choice-active']).toBe('#389e0d');
    });

    it('falls back to uni runtime hostTheme, appTheme, and osTheme when no mode class is set', () => {
        vi.stubGlobal('uni', { getAppBaseInfo: () => ({ hostTheme: 'dark' }) });
        expect(resolveUniThemePalette()['--canvas-ui-choice-color']).toBe('#e6e6e6');

        vi.stubGlobal('uni', {
            getAppBaseInfo: () => ({ appTheme: 'auto' }),
            getDeviceInfo: () => ({ osTheme: 'dark' }),
        });
        expect(resolveUniThemePalette('theme-red')['--canvas-ui-choice-color']).toBe('#e6e6e6');
        expect(resolveUniThemePalette('theme-red')['--canvas-ui-choice-active']).toBe('#ec2f3e');
    });

    it('subscribes and unsubscribes host, app, and OS theme listeners', () => {
        const hostListeners = new Set<(res: { hostTheme?: string }) => void>();
        const appListeners = new Set<(res: { appTheme?: string }) => void>();
        const osListeners = new Set<(res: { osTheme?: string }) => void>();
        vi.stubGlobal('uni', {
            onHostThemeChange: (cb: (res: { hostTheme?: string }) => void) => hostListeners.add(cb),
            offHostThemeChange: (cb: (res: { hostTheme?: string }) => void) =>
                hostListeners.delete(cb),
            onAppThemeChange: (cb: (res: { appTheme?: string }) => void) => appListeners.add(cb),
            offAppThemeChange: (cb: (res: { appTheme?: string }) => void) =>
                appListeners.delete(cb),
            onOsThemeChange: (cb: (res: { osTheme?: string }) => void) => osListeners.add(cb),
            offOsThemeChange: (cb: (res: { osTheme?: string }) => void) => osListeners.delete(cb),
        });

        const onChange = vi.fn();
        const stop = subscribeUniThemeChange(onChange);
        expect(hostListeners.size).toBe(1);
        expect(appListeners.size).toBe(1);
        expect(osListeners.size).toBe(1);

        hostListeners.forEach((cb) => cb({ hostTheme: 'dark' }));
        appListeners.forEach((cb) => cb({ appTheme: 'light' }));
        osListeners.forEach((cb) => cb({ osTheme: 'dark' }));
        expect(onChange).toHaveBeenCalledTimes(3);

        stop();
        expect(hostListeners.size).toBe(0);
        expect(appListeners.size).toBe(0);
        expect(osListeners.size).toBe(0);
    });

    it('isolates per-canvas theme colors and propagates through theme canvas sources', () => {
        const darkCanvas = { id: 'dark' } as unknown as HTMLCanvasElement;
        const lightCanvas = { id: 'light' } as unknown as HTMLCanvasElement;
        const offscreen = { id: 'offscreen' } as unknown as OffscreenCanvas;
        const darkContext = { canvas: darkCanvas } as unknown as CanvasRenderingContext2D;
        const lightContext = { canvas: lightCanvas } as unknown as CanvasRenderingContext2D;
        const offscreenContext = { canvas: offscreen } as unknown as CanvasRenderingContext2D;

        setCanvasThemeColors(darkCanvas, resolveUniThemePalette('dark'));
        setCanvasThemeColors(lightCanvas, resolveUniThemePalette('theme-light'));
        setThemeCanvasSource(offscreen, darkCanvas);

        expect(themeColor(darkContext, '--canvas-ui-choice-color', '#333')).toBe('#e6e6e6');
        expect(themeColor(offscreenContext, '--canvas-ui-choice-color', '#333')).toBe('#e6e6e6');
        expect(themeColor(lightContext, '--canvas-ui-choice-color', '#333')).toBe('#333333');

        setCanvasThemeColors(darkCanvas, null);
        expect(themeColor(darkContext, '--canvas-ui-choice-color', '#333')).toBe('#333');
    });
});
