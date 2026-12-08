import type { ComponentKind } from '../types';

export const kindSymbol = Symbol.for('rnative55.web-canvas-ui.kind');

export function isButtonKind(kind: string): kind is 'button' | 'glassButton' {
    return kind === 'button' || kind === 'glassButton';
}

export function isSliderKind(kind: string): kind is 'slider' | 'glassSlider' {
    return kind === 'slider' || kind === 'glassSlider';
}

export function isInputKind(kind: string): kind is 'input' | 'glassInput' {
    return kind === 'input' || kind === 'glassInput';
}

export function isSwitchKind(kind: string): kind is 'switch' | 'glassSwitch' {
    return kind === 'switch' || kind === 'glassSwitch';
}

export function isRadioKind(kind: string): kind is 'radio' | 'glassRadio' {
    return kind === 'radio' || kind === 'glassRadio';
}

export function isCheckboxKind(kind: string): kind is 'checkbox' | 'glassCheckbox' {
    return kind === 'checkbox' || kind === 'glassCheckbox';
}

export type MarkedComponent<Props = Record<string, unknown>> = ((props: Props) => null) & {
    displayName?: string;
    [kindSymbol]?: ComponentKind;
};

export function createComponent<Props>(kind: ComponentKind): MarkedComponent<Props> {
    const component = (() => null) as MarkedComponent<Props>;
    component.displayName = kind[0].toUpperCase() + kind.slice(1);
    component[kindSymbol] = kind;
    return component;
}
