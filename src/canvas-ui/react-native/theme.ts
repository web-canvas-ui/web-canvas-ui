import type { NativeCanvasNode } from './scene';
import { nativeThemeTokens } from './theme-tokens';

interface NativeCanvasTheme {
    mode?: 'light' | 'dark';
    color?: 'blue' | 'green' | 'purple' | 'orange' | 'red';
}

export function nativeThemeFromClassName(className?: string): NativeCanvasTheme | undefined {
    const classes = new Set(className?.split(/\s+/) ?? []);
    const color = (['blue', 'green', 'purple', 'orange', 'red'] as const)
        .filter((name) => classes.has(`theme-${name}`))
        .at(-1);
    if (!color && !classes.has('dark') && !classes.has('theme-light')) return undefined;
    return { mode: classes.has('dark') ? 'dark' : 'light', color };
}

export function nativePalette(theme: NativeCanvasTheme = {}) {
    const dark = theme.mode === 'dark';
    return {
        ...nativeThemeTokens.base,
        ...(dark ? nativeThemeTokens.dark : {}),
        ...(theme.color ? nativeThemeTokens.themes[theme.color][dark ? 'dark' : 'light'] : {}),
    };
}

export function applyNativeTheme(
    nodes: NativeCanvasNode[],
    theme: NativeCanvasTheme,
): NativeCanvasNode[] {
    const palette = nativePalette(theme);
    const dark = theme.mode === 'dark';
    return nodes.map((node) => {
        let defaults: Record<string, unknown> = {};
        switch (node.type) {
            case 'button':
                defaults =
                    node.props._paginationButton === true && node.props._paginationSelected !== true
                        ? {
                              backgroundColor: palette['--canvas-ui-dropdown-background'],
                              pressedBackgroundColor: palette['--canvas-ui-dropdown-background'],
                              borderColor: palette['--canvas-ui-dropdown-border'],
                              fontColor: palette['--canvas-ui-text-color'],
                          }
                        : node.props._counterButton === true
                          ? {
                                backgroundColor: palette['--canvas-ui-counter-button-background'],
                                pressedBackgroundColor:
                                    palette['--canvas-ui-counter-button-pressed-background'],
                                fontColor: palette['--canvas-ui-counter-button-color'],
                            }
                          : {
                                backgroundColor: palette['--canvas-ui-button-background'],
                                pressedBackgroundColor:
                                    palette['--canvas-ui-button-pressed-background'],
                                fontColor: palette['--canvas-ui-button-color'],
                            };
                break;
            case 'upload':
                defaults = {
                    backgroundColor: palette['--canvas-ui-button-background'],
                    textColor: palette['--canvas-ui-button-color'],
                    _uploadFileColor: palette['--canvas-ui-input-color'],
                };
                break;
            case 'glassButton':
                defaults = { fontColor: palette['--canvas-ui-text-color'] };
                break;
            case 'input':
            case 'textarea':
            case 'inputNumber':
            case 'datePicker':
                defaults = {
                    color: palette['--canvas-ui-input-color'],
                    bgColor: palette['--canvas-ui-input-background'],
                    borderColor: palette['--canvas-ui-input-border'],
                    focusBorderColor: palette['--canvas-ui-input-focus-border'],
                    placeholderColor: palette['--canvas-ui-input-placeholder-color'],
                };
                break;
            case 'glassInput':
                defaults = {
                    color: palette['--canvas-ui-text-color'],
                    placeholderColor: dark ? '#ffffffaa' : '#1e293baa',
                    focusBorderColor: '#ffffffcc',
                };
                break;
            case 'switch':
                defaults = {
                    onColor: palette['--canvas-ui-switch-on'],
                    offColor: palette['--canvas-ui-switch-off'],
                    thumbColor: palette['--canvas-ui-switch-thumb'],
                };
                break;
            case 'glassSwitch':
                defaults = { _glassOnColor: palette['--canvas-ui-switch-on'] };
                break;
            case 'slider':
                defaults = {
                    activeColor: palette['--canvas-ui-slider-active'],
                    trackColor: palette['--canvas-ui-slider-track'],
                    thumbColor: palette['--canvas-ui-slider-thumb'],
                };
                break;
            case 'glassSlider':
                defaults = { _glassActiveColor: palette['--canvas-ui-slider-active'] };
                break;
            case 'progress':
                defaults = {
                    color: palette['--canvas-ui-progress-active'],
                    trackColor: palette['--canvas-ui-progress-track'],
                    textColor: palette['--canvas-ui-progress-text'],
                };
                break;
            case 'text':
                defaults = { color: palette['--canvas-ui-text-color'] };
                break;
            case 'icon':
                defaults = { color: palette['--canvas-ui-icon-color'] };
                break;
            case 'glassRadio':
            case 'glassCheckbox':
                defaults = {
                    color: palette['--canvas-ui-text-color'],
                    _glassActiveColor: palette['--canvas-ui-choice-active'],
                    disabledColor: palette['--canvas-ui-choice-disabled'],
                };
                break;
            case 'radio':
            case 'checkbox':
                defaults = {
                    color: palette['--canvas-ui-choice-color'],
                    activeColor: palette['--canvas-ui-choice-active'],
                    borderColor: palette['--canvas-ui-choice-border'],
                    disabledColor: palette['--canvas-ui-choice-disabled'],
                    _choiceDisabledBackground: palette['--canvas-ui-choice-disabled-background'],
                };
                break;
            case 'alert': {
                const type = node.props.type;
                const alertType =
                    type === 'success' || type === 'warning' || type === 'error' ? type : 'info';
                defaults = {
                    color: palette['--canvas-ui-alert-color'],
                    backgroundColor: palette[`--canvas-ui-alert-${alertType}-background`],
                    _alertBorder: palette[`--canvas-ui-alert-${alertType}-border`],
                    _alertIcon: palette[`--canvas-ui-alert-${alertType}-icon`],
                };
                break;
            }
            case 'dropdown':
                defaults = {
                    color: palette['--canvas-ui-dropdown-color'],
                    bgColor: palette['--canvas-ui-dropdown-background'],
                    borderColor: palette['--canvas-ui-dropdown-border'],
                    focusBorderColor: palette['--canvas-ui-dropdown-focus-border'],
                    _placeholderColor: palette['--canvas-ui-dropdown-placeholder-color'],
                    _optionBackground: palette['--canvas-ui-dropdown-option-background'],
                    _optionBorder: palette['--canvas-ui-dropdown-option-border'],
                    _disabledColor: palette['--canvas-ui-dropdown-disabled-color'],
                };
                break;
            case 'pagination':
            case 'dialog':
            case 'image':
            case 'video':
                defaults = {
                    color: palette['--canvas-ui-text-color'],
                    backgroundColor: palette['--canvas-ui-dropdown-background'],
                };
                break;
        }
        return { ...node, props: { ...defaults, ...node.props } };
    });
}
