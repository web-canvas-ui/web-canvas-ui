import type { UniAppRuntime } from './runtime';
import { uniThemeTokens } from './theme-tokens';

declare const uni: UniAppRuntime | undefined;

type ThemeColorName = keyof typeof uniThemeTokens.themes;
type ThemeMode = 'light' | 'dark';

const THEME_COLOR_NAMES: readonly ThemeColorName[] = ['blue', 'green', 'purple', 'orange', 'red'];

function collectClassNames(value: unknown, result: Set<string>): void {
    if (!value) return;
    if (typeof value === 'string') {
        for (const token of value.split(/\s+/)) {
            if (token) result.add(token);
        }
        return;
    }
    if (Array.isArray(value)) {
        for (const item of value) collectClassNames(item, result);
        return;
    }
    if (typeof value === 'object') {
        for (const [key, enabled] of Object.entries(value)) {
            if (enabled) collectClassNames(key, result);
        }
    }
}

function runtimeThemeMode(): ThemeMode {
    if (typeof uni === 'undefined') return 'light';
    const baseInfo = uni.getAppBaseInfo?.();
    if (baseInfo?.appTheme === 'dark') return 'dark';
    if (baseInfo?.appTheme === 'light') return 'light';
    if (baseInfo?.appTheme === 'auto') {
        return uni.getDeviceInfo?.()?.osTheme === 'dark' ? 'dark' : 'light';
    }
    if (baseInfo?.hostTheme === 'dark' || baseInfo?.theme === 'dark') return 'dark';
    if (baseInfo?.hostTheme === 'light' || baseInfo?.theme === 'light') return 'light';
    if (uni.getDeviceInfo?.()?.osTheme === 'dark') return 'dark';
    return 'light';
}

export function resolveUniThemePalette(classValue?: unknown): Record<string, string> {
    const classes = new Set<string>();
    collectClassNames(classValue, classes);
    let color: ThemeColorName | undefined;
    for (const name of THEME_COLOR_NAMES) {
        if (classes.has(`theme-${name}`)) color = name;
    }
    const mode: ThemeMode = classes.has('dark')
        ? 'dark'
        : classes.has('theme-light')
          ? 'light'
          : runtimeThemeMode();
    const dark = mode === 'dark';
    return {
        ...uniThemeTokens.base,
        ...(dark ? uniThemeTokens.dark : {}),
        ...(color ? uniThemeTokens.themes[color][dark ? 'dark' : 'light'] : {}),
    };
}

export function subscribeUniThemeChange(onChange: () => void): () => void {
    if (typeof uni === 'undefined') return () => {};
    const hostHandler = () => onChange();
    const appHandler = () => onChange();
    const osHandler = () => onChange();
    uni.onHostThemeChange?.(hostHandler);
    uni.onAppThemeChange?.(appHandler);
    uni.onOsThemeChange?.(osHandler);
    return () => {
        if (typeof uni === 'undefined') return;
        uni.offHostThemeChange?.(hostHandler);
        uni.offAppThemeChange?.(appHandler);
        uni.offOsThemeChange?.(osHandler);
    };
}
