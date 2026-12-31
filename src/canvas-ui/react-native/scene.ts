import { sliderValueAt } from '../components/Slider/logic';
import type { ReactNode } from 'react';
import { textInputHeight } from '../components/Input/size';
import {
    SWITCH_HEIGHT,
    SWITCH_WIDTH,
    switchIconSize,
    switchTextBounds,
    validateSwitchIcons,
    validateSwitchText,
} from '../components/Switch/switch';
import { nativeIconSegments, nativeSolidIcon } from './icon';
import { validateInputNumber } from '../components/InputNumber/logic';
import {
    choiceOptions,
    optionLayoutWidth,
    type ChoiceOption,
} from '../components/ChoiceGroup/choiceGroup';
import { estimateTextWidth, TEXT_LINE_HEIGHT } from '../components/draw-utils';
import { dropdownMetrics } from '../components/Dropdown/logic';
import { circleProgressGeometry, progressRatio } from '../components/Progress/logic';
import { validateDateBounds } from '../components/DatePicker/logic';
import { alertCloseBounds, alertColors, alertSize, validateAlert } from '../components/Alert/alert';
import type { AlertType } from '../components/Alert';
import type { DropdownOption } from '../components/Dropdown/dropdown';
import {
    resolveMediaObjectPosition,
    type MediaObjectFit,
    type MediaObjectPosition,
} from '../components/draw-utils';
import type { Transform } from '../types';
import type { TextProps } from '../components/Text';
import { nativeLocalPoint, nativePoint } from './transform';
import { nativeThemeTokens } from './theme-tokens';
import { GLASS_ACTIVE_TRACK_OPACITY } from '../glass-components/glass-theme';
import { glassGradient } from '../glass-components/glass-options';
import { tabIconStart } from '../components/Tabs/logic';
import {
    characterLayers,
    characterPose,
    mergeCharacterWeapons,
    resolveCharacterWeaponChildren,
    validateCharacter,
    type CharacterProps,
} from '../components/Character';
import { multiplyTransform } from '../engine/transform';
import { composeNativeTransforms } from './transform';

export type NativeCanvasKind =
    | 'rect'
    | 'circle'
    | 'character'
    | 'weapon'
    | 'text'
    | 'button'
    | 'glassButton'
    | 'input'
    | 'textarea'
    | 'inputNumber'
    | 'switch'
    | 'slider'
    | 'radio'
    | 'checkbox'
    | 'dropdown'
    | 'datePicker'
    | 'tabs'
    | 'tabItem'
    | 'collapse'
    | 'collapseItem'
    | 'carousel'
    | 'carouselItem'
    | 'progress'
    | 'pagination'
    | 'counter'
    | 'table'
    | 'menu'
    | 'dialog'
    | 'alert'
    | 'tooltip'
    | 'popover'
    | 'popoverContent'
    | 'image'
    | 'icon'
    | 'upload'
    | 'video'
    | 'scrollView'
    | 'stack'
    | 'flex'
    | 'group'
    | 'form'
    | 'formItem'
    | 'grid'
    | 'gridItem'
    | 'glassTabs'
    | 'glassCard'
    | 'glassSlider'
    | 'glassSwitch'
    | 'glassRadio'
    | 'glassCheckbox'
    | 'glassInput'
    | 'customDraw'
    | 'canvasView';

export interface NativeCanvasNode {
    type: NativeCanvasKind;
    key: string;
    props: Record<string, unknown>;
    hidden?: boolean;
    stateKey?: string;
    children?: NativeCanvasNode[];
    dialogChildren?: ReactNode;
    tooltipKeys?: string[];
    popoverKeys?: string[];
    popoverChildren?: ReactNode;
    scrollChildren?: ReactNode;
    scrollChildrenAt?: (scrollTop: number) => ReactNode;
    gridViewport?: boolean;
    unboundedGrid?: boolean;
    transformedGroup?: boolean;
    glassTab?: NativeGlassTab;
    transform?: Transform;
    clip?: NativeClip;
}

export interface NativeGlassTab {
    key: string;
    index: number;
    count: number;
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface NativeClip {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface NativeTransformed {
    transform?: Transform;
    clip?: NativeClip;
}

export interface NativeTextLayer extends NativeTransformed {
    key: string;
    text: string;
    x: number;
    y: number;
    width: number;
    height: number;
    fontSize: number;
    fontFamily: string;
    color: string;
    textAlign: 'left' | 'center' | 'right';
    fontWeight: 'normal' | 'bold' | '600';
    textDecoration?: TextProps['textDecoration'];
    button: boolean;
    centerVertically?: boolean;
    numberOfLines?: number;
    ellipsizeMode?: 'clip';
    lineHeight?: number;
    textOffsetY?: number;
    baseline?: CanvasTextBaseline;
    accessibilityHidden?: boolean;
}

export function nativeTextLayersEqual(a: NativeTextLayer, b: NativeTextLayer): boolean {
    if (Object.keys(a).length !== Object.keys(b).length) return false;
    for (const [key, value] of Object.entries(a)) {
        if (!Object.hasOwn(b, key)) return false;
        if (key !== 'transform' && key !== 'clip' && !Object.is(value, Reflect.get(b, key)))
            return false;
    }
    if (
        a.transform !== b.transform &&
        (!a.transform ||
            !b.transform ||
            a.transform.length !== b.transform.length ||
            a.transform.some((value, index) => value !== b.transform?.[index]))
    )
        return false;
    if (a.clip === b.clip) return true;
    return (
        a.clip !== undefined &&
        b.clip !== undefined &&
        a.clip.x === b.clip.x &&
        a.clip.y === b.clip.y &&
        a.clip.width === b.clip.width &&
        a.clip.height === b.clip.height
    );
}

export interface NativeImageLayer extends NativeTransformed {
    key: string;
    order: number;
    src: string;
    x: number;
    y: number;
    width: number;
    height: number;
    objectFit: MediaObjectFit;
    objectPosition?: MediaObjectPosition;
    onError?: (error: Error) => void;
}

export interface NativeAlertLayer extends NativeTransformed {
    key: string;
    order: number;
    text: string;
    assertive: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface NativeButtonHitRegion extends NativeTransformed {
    glass?: boolean;
    glassTab?: NativeGlassTab;
    radio?: boolean;
    checked?: boolean;
    key: string;
    order: number;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
    disabled: boolean;
    onClick?: () => void;
}

export interface NativeNumberInputConfig {
    value?: number | null;
    defaultValue: number | null;
    min?: number;
    max?: number;
    step: number;
    ariaLabel: string;
    onChange?: (value: number | null) => void;
}

export interface NativeInputLayer extends NativeTransformed {
    key: string;
    order: number;
    hidden: boolean;
    ariaLabel?: string;
    x: number;
    y: number;
    width: number;
    height: number;
    value?: string;
    defaultValue: string;
    placeholder: string;
    placeholderColor: string;
    type: 'text' | 'password' | 'number' | 'email' | 'tel' | 'url' | 'search';
    fontSize: number;
    fontFamily: string;
    color: string;
    backgroundColor: string;
    borderColor: string;
    focusBorderColor: string;
    borderRadius: number;
    padding: number;
    disabled: boolean;
    readOnly: boolean;
    clearable: boolean;
    maxLength?: number;
    multiline: boolean;
    number?: NativeNumberInputConfig;
    onChange?: (value: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
}

export interface NativeDropdownLayer extends NativeTransformed {
    key: string;
    order: number;
    hidden: boolean;
    ariaLabel: string;
    x: number;
    y: number;
    width: number;
    height: number;
    options: DropdownOption[];
    value?: string;
    defaultValue: string;
    placeholder: string;
    searchable: boolean;
    clearable: boolean;
    disabled: boolean;
    maxVisibleOptions?: number;
    fontSize: number;
    color: string;
    backgroundColor: string;
    borderColor: string;
    focusBorderColor: string;
    borderRadius: number;
    placeholderColor: string;
    optionBackground: string;
    optionBorder: string;
    disabledColor: string;
    onChange?: (value: string) => void;
}

export interface NativeDatePickerLayer extends NativeTransformed {
    key: string;
    order: number;
    hidden: boolean;
    ariaLabel: string;
    x: number;
    y: number;
    width: number;
    height: number;
    value?: string;
    defaultValue: string;
    placeholder: string;
    minDate?: string;
    maxDate?: string;
    disabled: boolean;
    fontSize: number;
    color: string;
    backgroundColor: string;
    borderColor: string;
    focusBorderColor: string;
    borderRadius: number;
    placeholderColor: string;
    onChange?: (value: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
}

export interface NativeSwitchHitRegion extends NativeTransformed {
    key: string;
    order: number;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
    checked: boolean;
    controlled: boolean;
    disabled: boolean;
    onChange?: (checked: boolean) => void;
}

export interface NativeSliderHitRegion extends NativeTransformed {
    key: string;
    order: number;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
    value: number;
    controlled: boolean;
    disabled: boolean;
    min: number;
    max: number;
    step: number;
    onChange?: (value: number) => void;
}

interface NativeChoiceHitBase extends NativeTransformed {
    key: string;
    order: number;
    label: string;
    index: number;
    option: ChoiceOption;
    x: number;
    y: number;
    width: number;
    height: number;
    disabled: boolean;
    controlled: boolean;
}

export type NativeChoiceHitRegion = NativeChoiceHitBase &
    (
        | { kind: 'radio'; selected: string | undefined; onChange?: (value: string) => void }
        | { kind: 'checkbox'; selected: string[]; onChange?: (value: string[]) => void }
    );

export interface NativeChoiceLabelMeasurement {
    key: string;
    text: string;
    fontSize: number;
}

export interface NativeCanvasFrame {
    lenses?: {
        key: string;
        offset: number;
        target: number;
        dragging?: boolean;
        step: number;
        stepY?: number;
        axisX?: number;
        axisY?: number;
    }[];
    vertices: Float32Array;
    vertexCount: number;
    batches: { start: number; count: number; clip?: NativeClip }[];
    textLayers: NativeTextLayer[];
    images: NativeImageLayer[];
    buttons: NativeButtonHitRegion[];
    inputs: NativeInputLayer[];
    dropdowns: NativeDropdownLayer[];
    datePickers: NativeDatePickerLayer[];
    switches: NativeSwitchHitRegion[];
    sliders: NativeSliderHitRegion[];
    choices: NativeChoiceHitRegion[];
    choiceLabels: NativeChoiceLabelMeasurement[];
    alerts: NativeAlertLayer[];
}

export const FLOATS_PER_VERTEX = 12;
const DEFAULT_RECT_COLOR = 'transparent';
const DEFAULT_BUTTON_COLOR = '#1677ff';
const DEFAULT_BUTTON_TEXT_COLOR = '#ffffff';
const PRESSED_BUTTON_COLOR = '#0958d9';

function numberProp(props: Record<string, unknown>, key: string, fallback: number): number {
    const value = props[key];
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function stringProp(props: Record<string, unknown>, key: string, fallback: string): string {
    const value = props[key];
    return typeof value === 'string' ? value : fallback;
}

function optionalStringProp(props: Record<string, unknown>, key: string): string | undefined {
    const value = props[key];
    if (value === undefined) return undefined;
    if (typeof value !== 'string')
        throw new TypeError(`React Native input "${key}" must be a string.`);
    return value;
}

function accessibleLabel(props: Record<string, unknown>, fallback: string): string {
    return typeof props.ariaLabel === 'string' && props.ariaLabel.trim()
        ? props.ariaLabel
        : fallback;
}

function createInputLayer(
    node: NativeCanvasNode,
    x: number,
    y: number,
    width: number,
    order: number,
): NativeInputLayer {
    const props = node.props;
    const maxLength = props.maxLength;
    if (
        maxLength !== undefined &&
        (typeof maxLength !== 'number' || !Number.isInteger(maxLength) || maxLength < 0)
    ) {
        throw new RangeError('React Native input maxLength must be a non-negative integer.');
    }
    const type = props.type ?? 'text';
    if (
        type !== 'text' &&
        type !== 'password' &&
        type !== 'number' &&
        type !== 'email' &&
        type !== 'tel' &&
        type !== 'url' &&
        type !== 'search'
    ) {
        throw new Error(`Unsupported React Native input type "${String(type)}".`);
    }
    return {
        key: node.key,
        order,
        hidden: node.hidden === true || props.visible === false,
        ariaLabel: optionalStringProp(props, 'ariaLabel'),
        x,
        y,
        width,
        height: textInputHeight(props, node.type === 'textarea'),
        value: props.value === null ? '' : optionalStringProp(props, 'value'),
        defaultValue: stringProp(props, 'defaultValue', ''),
        placeholder: stringProp(props, 'placeholder', ''),
        placeholderColor: stringProp(props, 'placeholderColor', '#999999'),
        type,
        fontSize: numberProp(props, 'fontSize', 14),
        fontFamily: stringProp(props, 'fontFamily', 'sans-serif'),
        color: stringProp(props, 'color', '#333333'),
        backgroundColor: stringProp(props, 'bgColor', '#ffffff'),
        borderColor: stringProp(props, 'borderColor', '#d9d9d9'),
        focusBorderColor: stringProp(props, 'focusBorderColor', '#1677ff'),
        borderRadius: numberProp(props, 'borderRadius', 4),
        padding: numberProp(props, 'padding', 8),
        disabled: props.disabled === true,
        readOnly: props.readOnly === true,
        clearable: props.clearable === true,
        maxLength,
        multiline: node.type === 'textarea',
        onChange:
            typeof props.onChange === 'function'
                ? (props.onChange as (value: string) => void)
                : undefined,
        onFocus: typeof props.onFocus === 'function' ? (props.onFocus as () => void) : undefined,
        onBlur: typeof props.onBlur === 'function' ? (props.onBlur as () => void) : undefined,
    };
}

function createNumberInputLayer(
    node: NativeCanvasNode,
    x: number,
    y: number,
    width: number,
    order: number,
): NativeInputLayer {
    const props = node.props;
    validateInputNumber(props);
    const input = createInputLayer(
        {
            ...node,
            props: {
                ...props,
                value: undefined,
                defaultValue: undefined,
                onChange: undefined,
                type: 'number',
                clearable: false,
            },
        },
        x,
        y,
        width,
        order,
    );
    return {
        ...input,
        number: {
            value:
                props.value === null || typeof props.value === 'number' ? props.value : undefined,
            defaultValue: typeof props.defaultValue === 'number' ? props.defaultValue : null,
            min: typeof props.min === 'number' ? props.min : undefined,
            max: typeof props.max === 'number' ? props.max : undefined,
            step: numberProp(props, 'step', 1),
            ariaLabel: stringProp(props, 'ariaLabel', 'Input number'),
            onChange:
                typeof props.onChange === 'function'
                    ? (props.onChange as (value: number | null) => void)
                    : undefined,
        },
    };
}

function colorToRgba(color: string): [number, number, number, number] {
    const hex = color.trim().toLowerCase();
    if (hex === 'transparent') return [0, 0, 0, 0];
    if (hex === 'black') return [0, 0, 0, 1];
    if (hex === 'white') return [1, 1, 1, 1];

    const shortHex = /^#([\da-f]{3})$/i.exec(hex);
    if (shortHex) {
        const [red, green, blue] = shortHex[1]
            .split('')
            .map((digit) => parseInt(digit + digit, 16));
        return [red / 255, green / 255, blue / 255, 1];
    }

    const fullHex = /^#([\da-f]{6})([\da-f]{2})?$/i.exec(hex);
    if (fullHex) {
        const value = fullHex[1];
        return [
            parseInt(value.slice(0, 2), 16) / 255,
            parseInt(value.slice(2, 4), 16) / 255,
            parseInt(value.slice(4, 6), 16) / 255,
            fullHex[2] ? parseInt(fullHex[2], 16) / 255 : 1,
        ];
    }

    throw new Error(
        `Unsupported React Native WebGPU color "${color}". Use hex, transparent, black, or white.`,
    );
}

type NativeGradientStop = {
    offset: number;
    color: [number, number, number, number];
};

interface NativeRectGradient {
    from: { x: number; y: number };
    to: { x: number; y: number };
    width: number;
    height: number;
    stops: NativeGradientStop[];
}

interface NativeConicGradient {
    stops: NativeGradientStop[];
}

interface NativeRadialGradient {
    stops: NativeGradientStop[];
}

function nativeRectGradient(
    value: unknown,
    width: number,
    height: number,
): NativeRectGradient | undefined {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('type' in value) ||
        value.type !== 'linear'
    )
        return undefined;
    if (!('stops' in value) || !Array.isArray(value.stops) || value.stops.length === 0)
        throw new TypeError('Rect gradients require at least one color stop.');

    const hasFrom = 'from' in value;
    const hasTo = 'to' in value;
    let from: { x: number; y: number };
    let to: { x: number; y: number };
    if (hasFrom || hasTo) {
        if (
            !hasFrom ||
            !hasTo ||
            !isNativeGradientPoint(value.from) ||
            !isNativeGradientPoint(value.to)
        )
            throw new TypeError(
                'Rect gradient from and to points must use coordinates from 0 to 1.',
            );
        from = value.from;
        to = value.to;
    } else {
        const direction = 'direction' in value ? value.direction : undefined;
        if (
            direction !== undefined &&
            direction !== 'vertical' &&
            direction !== 'horizontal' &&
            direction !== 'diagonal'
        )
            throw new TypeError(
                'Rect gradient direction must be vertical, horizontal, or diagonal.',
            );
        from = { x: 0, y: 0 };
        to =
            direction === 'horizontal'
                ? { x: 1, y: 0 }
                : direction === 'diagonal'
                  ? { x: 1, y: 1 }
                  : { x: 0, y: 1 };
    }
    if (from.x === to.x && from.y === to.y)
        throw new TypeError('Rect gradient from and to points must be different.');

    const stops = value.stops.map((stop: unknown) => {
        if (
            typeof stop !== 'object' ||
            stop === null ||
            !('offset' in stop) ||
            typeof stop.offset !== 'number' ||
            !Number.isFinite(stop.offset) ||
            stop.offset < 0 ||
            stop.offset > 1 ||
            !('color' in stop) ||
            typeof stop.color !== 'string'
        )
            throw new TypeError('Rect gradient stops require a color and an offset from 0 to 1.');
        return { offset: stop.offset, color: colorToRgba(stop.color) };
    });
    stops.sort((a, b) => a.offset - b.offset);
    return { from, to, width, height, stops };
}

function nativeConicGradient(value: unknown): NativeConicGradient | undefined {
    if (typeof value !== 'object' || value === null || !('type' in value) || value.type !== 'conic')
        return undefined;
    if (!('stops' in value) || !Array.isArray(value.stops) || value.stops.length === 0)
        throw new TypeError('Circle conic gradients require at least one color stop.');
    const stops = value.stops.map((stop: unknown) => {
        if (
            typeof stop !== 'object' ||
            stop === null ||
            !('offset' in stop) ||
            typeof stop.offset !== 'number' ||
            !Number.isFinite(stop.offset) ||
            stop.offset < 0 ||
            stop.offset > 1 ||
            !('color' in stop) ||
            typeof stop.color !== 'string'
        )
            throw new TypeError('Circle gradient stops require a color and an offset from 0 to 1.');
        return { offset: stop.offset, color: colorToRgba(stop.color) };
    });
    stops.sort((a, b) => a.offset - b.offset);
    return { stops };
}

function nativeRadialGradient(value: unknown): NativeRadialGradient | undefined {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('type' in value) ||
        value.type !== 'radial'
    )
        return undefined;
    if (!('stops' in value) || !Array.isArray(value.stops) || value.stops.length === 0)
        throw new TypeError('Circle radial gradients require at least one color stop.');
    const stops = value.stops.map((stop: unknown) => {
        if (
            typeof stop !== 'object' ||
            stop === null ||
            !('offset' in stop) ||
            typeof stop.offset !== 'number' ||
            !Number.isFinite(stop.offset) ||
            stop.offset < 0 ||
            stop.offset > 1 ||
            !('color' in stop) ||
            typeof stop.color !== 'string'
        )
            throw new TypeError('Circle gradient stops require a color and an offset from 0 to 1.');
        return { offset: stop.offset, color: colorToRgba(stop.color) };
    });
    stops.sort((a, b) => a.offset - b.offset);
    return { stops };
}

function isNativeGradientPoint(value: unknown): value is { x: number; y: number } {
    return (
        typeof value === 'object' &&
        value !== null &&
        'x' in value &&
        typeof value.x === 'number' &&
        Number.isFinite(value.x) &&
        value.x >= 0 &&
        value.x <= 1 &&
        'y' in value &&
        typeof value.y === 'number' &&
        Number.isFinite(value.y) &&
        value.y >= 0 &&
        value.y <= 1
    );
}

function nativeRectGradientColor(
    gradient: NativeRectGradient,
    x: number,
    y: number,
): [number, number, number, number] {
    const fromX = gradient.from.x * gradient.width;
    const fromY = gradient.from.y * gradient.height;
    const dx = (gradient.to.x - gradient.from.x) * gradient.width;
    const dy = (gradient.to.y - gradient.from.y) * gradient.height;
    const lengthSquared = dx * dx + dy * dy;
    const pointX = x * gradient.width;
    const pointY = y * gradient.height;
    const position = Math.max(
        0,
        Math.min(1, ((pointX - fromX) * dx + (pointY - fromY) * dy) / lengthSquared),
    );
    return nativeGradientColorAt(gradient.stops, position);
}

function nativeGradientColorAt(
    stops: NativeGradientStop[],
    position: number,
): [number, number, number, number] {
    const first = stops[0];
    if (position <= first.offset) return first.color;
    for (let index = 1; index < stops.length; index++) {
        const stop = stops[index];
        if (position > stop.offset) continue;
        const previous = stops[index - 1];
        if (position === stop.offset) {
            while (index + 1 < stops.length && stops[index + 1].offset === position) index++;
            return stops[index].color;
        }
        const ratio = (position - previous.offset) / (stop.offset - previous.offset);
        return previous.color.map(
            (channel, channelIndex) => channel + (stop.color[channelIndex] - channel) * ratio,
        ) as [number, number, number, number];
    }
    return stops[stops.length - 1].color;
}

function glassTrackColor(color: string): [number, number, number, number] {
    const rgba = colorToRgba(color);
    rgba[3] *= GLASS_ACTIVE_TRACK_OPACITY;
    return rgba;
}

function applyGlassOptions(
    vertices: number[],
    start: number,
    props: Record<string, unknown>,
): void {
    const gradient = glassGradient(props.gradient);
    const from = gradient && colorToRgba(gradient.from);
    const to = gradient && colorToRgba(gradient.to);
    for (let i = start; i < vertices.length; i += FLOATS_PER_VERTEX) {
        if (props.frosted === true) vertices[i + 11] += 2;
        if (from && to) {
            vertices[i + 11] += 4;
            const t = (vertices[i + 6] / vertices[i + 8] + vertices[i + 7] / vertices[i + 9]) / 2;
            for (let channel = 0; channel < 4; channel++) {
                vertices[i + 2 + channel] = from[channel] + (to[channel] - from[channel]) * t;
            }
        }
    }
}

function createTextLayer(
    node: NativeCanvasNode,
    x: number,
    y: number,
    width: number,
    height: number,
    button: boolean,
    glassButton: boolean,
): NativeTextLayer | null {
    const props = node.props;
    let value = button
        ? (props.text ?? props.children)
        : (props.text ??
          props.title ??
          props.placeholder ??
          (Array.isArray(props.options)
              ? props.options
                    .map((option) =>
                        typeof option === 'string'
                            ? option
                            : typeof option === 'object' && option !== null && 'label' in option
                              ? String((option as { label?: unknown }).label ?? '')
                              : '',
                    )
                    .filter(Boolean)
                    .join('  ·  ')
              : undefined) ??
          (node.type === 'progress' ? `${Math.round(numberProp(props, 'value', 0))}%` : undefined));
    if (typeof value !== 'string' && typeof value !== 'number') {
        if (node.type === 'datePicker') value = stringProp(props, 'placeholder', 'Select date');
        else if (node.type === 'dropdown') value = stringProp(props, 'placeholder', 'Select');
        else if (node.type === 'upload') value = stringProp(props, 'text', 'Upload');
        else if (node.type === 'image') value = stringProp(props, 'alt', 'Image');
        else if (node.type === 'video') value = 'Video';
        else if (node.type === 'customDraw') value = 'Custom drawing';
        else if (node.type === 'canvasView') value = 'Canvas view';
    }
    if (typeof value !== 'string' && typeof value !== 'number') return null;

    const align = props.textAlign;
    const baseline = props.baseline;
    const fontSize = numberProp(props, 'fontSize', button ? 15 : 16);
    const textLineHeight =
        node.type === 'text' && fontSize > 0 ? fontSize * TEXT_LINE_HEIGHT : undefined;
    const requestedLines =
        typeof props.maxLines === 'number' && Number.isFinite(props.maxLines)
            ? props.maxLines
            : undefined;
    const availableTextHeight = props.height ?? props._availableHeight;
    const inheritedLines =
        textLineHeight !== undefined &&
        typeof availableTextHeight === 'number' &&
        Number.isFinite(availableTextHeight) &&
        availableTextHeight > 0
            ? Math.max(1, Math.floor(availableTextHeight / textLineHeight))
            : undefined;
    const lines = requestedLines === undefined ? inheritedLines : requestedLines;
    return {
        key: node.key,
        text: String(value),
        x,
        y,
        width,
        height,
        fontSize,
        fontFamily: stringProp(props, 'fontFamily', 'sans-serif'),
        color: stringProp(
            props,
            button ? 'fontColor' : 'color',
            glassButton
                ? '#1e293b'
                : button && props._paginationButton === true && props._paginationSelected !== true
                  ? nativeThemeTokens.base['--canvas-ui-text-color']
                  : button
                    ? DEFAULT_BUTTON_TEXT_COLOR
                    : '#333333',
        ),
        textAlign:
            align === 'left' || align === 'center' || align === 'right'
                ? align
                : button
                  ? 'center'
                  : 'left',
        fontWeight: props.fontWeight === 'bold' ? 'bold' : glassButton ? '600' : 'normal',
        ...(props._counterValue === true ? { centerVertically: true } : {}),
        ...(node.type === 'text' &&
        (props.textDecoration === 'none' ||
            props.textDecoration === 'underline' ||
            props.textDecoration === 'line-through' ||
            props.textDecoration === 'overline' ||
            props.textDecoration === 'underline line-through' ||
            props.textDecoration === 'underline overline' ||
            props.textDecoration === 'line-through overline' ||
            props.textDecoration === 'underline overline line-through')
            ? { textDecoration: props.textDecoration }
            : {}),
        button,
        numberOfLines:
            lines !== undefined && lines > 0 ? Math.max(1, Math.round(lines)) : undefined,
        lineHeight: textLineHeight,
        textOffsetY:
            props._counterValue === true
                ? 0
                : typeof props._textOffsetY === 'number' && Number.isFinite(props._textOffsetY)
                  ? props._textOffsetY
                  : textLineHeight === undefined
                    ? undefined
                    : -(textLineHeight - fontSize) / 2,
        ...(node.type === 'text' &&
        (baseline === 'top' ||
            baseline === 'hanging' ||
            baseline === 'middle' ||
            baseline === 'alphabetic' ||
            baseline === 'ideographic' ||
            baseline === 'bottom')
            ? { baseline }
            : {}),
    };
}

function appendRoundedRect(
    output: number[],
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
    color: [number, number, number, number],
    canvasWidth: number,
    canvasHeight: number,
    glassEffect: boolean,
    pressScale: number,
    clipWidth = width,
    angle = 0,
    strokeWidth = 0,
    antialias?: 'rounded' | { left: number; right: number },
    gradient?: NativeRectGradient,
): void {
    if (width <= 0 || height <= 0 || clipWidth <= 0) return;

    const clippedWidth = Math.min(width, clipWidth);
    const margin = glassEffect ? Math.min(12, height / 3) : 0;
    const leftMargin = antialias === 'rounded' ? 1 : (antialias?.left ?? margin);
    const rightMargin = antialias === 'rounded' ? 1 : (antialias?.right ?? margin);
    const verticalMargin = antialias === 'rounded' ? 1 : margin;
    const right = x + clippedWidth + rightMargin;
    const bottom = y + height + verticalMargin;
    const vertices = [
        [x - leftMargin, y - verticalMargin, -leftMargin, -verticalMargin],
        [right, y - verticalMargin, clippedWidth + rightMargin, -verticalMargin],
        [right, bottom, clippedWidth + rightMargin, height + verticalMargin],
        [x - leftMargin, y - verticalMargin, -leftMargin, -verticalMargin],
        [right, bottom, clippedWidth + rightMargin, height + verticalMargin],
        [x - leftMargin, bottom, -leftMargin, height + verticalMargin],
    ];
    const clampedRadius = Math.max(0, Math.min(radius, width / 2, height / 2));
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const cos = Math.cos(angle) * pressScale;
    const sin = Math.sin(angle) * pressScale;
    for (const [px, py, localX, localY] of vertices) {
        const scaledX = centerX + (px - centerX) * cos - (py - centerY) * sin;
        const scaledY = centerY + (py - centerY) * cos + (px - centerX) * sin;
        const vertexColor = gradient
            ? nativeRectGradientColor(gradient, localX / width, localY / height)
            : color;
        output.push(
            (scaledX / canvasWidth) * 2 - 1,
            1 - (scaledY / canvasHeight) * 2,
            ...vertexColor,
            localX * pressScale,
            localY * pressScale,
            width * pressScale,
            height * pressScale,
            antialias && antialias !== 'rounded' ? -1 : clampedRadius * pressScale,
            glassEffect ? 1 : strokeWidth > 0 ? -strokeWidth : 0,
        );
    }
}

const CONIC_GRADIENT_SEGMENTS = 256;
const CONIC_GRADIENT_EFFECT = -2000;
const RADIAL_GRADIENT_SEGMENTS = 64;
const RADIAL_GRADIENT_EFFECT = -2001;

function appendConicCircle(
    output: number[],
    x: number,
    y: number,
    radius: number,
    gradient: NativeConicGradient,
    canvasWidth: number,
    canvasHeight: number,
): void {
    if (radius <= 0) return;
    const size = radius * 2;
    const appendVertex = (
        localX: number,
        localY: number,
        color: [number, number, number, number],
    ) => {
        output.push(
            ((x - radius + localX) / canvasWidth) * 2 - 1,
            1 - ((y - radius + localY) / canvasHeight) * 2,
            ...color,
            localX,
            localY,
            size,
            size,
            radius,
            CONIC_GRADIENT_EFFECT,
        );
    };
    const angleStep = (2 * Math.PI) / CONIC_GRADIENT_SEGMENTS;
    for (let index = 0; index < CONIC_GRADIENT_SEGMENTS; index++) {
        const startAngle = -Math.PI / 2 + index * angleStep;
        const endAngle = startAngle + angleStep;
        const startOffset = index / CONIC_GRADIENT_SEGMENTS;
        const endOffset = (index + 1) / CONIC_GRADIENT_SEGMENTS;
        const middleOffset = (startOffset + endOffset) / 2;
        appendVertex(radius, radius, nativeGradientColorAt(gradient.stops, middleOffset));
        appendVertex(
            radius + radius * Math.cos(startAngle),
            radius + radius * Math.sin(startAngle),
            nativeGradientColorAt(gradient.stops, startOffset),
        );
        appendVertex(
            radius + radius * Math.cos(endAngle),
            radius + radius * Math.sin(endAngle),
            nativeGradientColorAt(gradient.stops, endOffset),
        );
    }
}

function appendRadialCircle(
    output: number[],
    x: number,
    y: number,
    radius: number,
    gradient: NativeRadialGradient,
    canvasWidth: number,
    canvasHeight: number,
): void {
    if (radius <= 0) return;
    const size = radius * 2;
    const segmentPadding = 1 / Math.cos(Math.PI / RADIAL_GRADIENT_SEGMENTS);
    const offsets = Array.from(new Set([0, ...gradient.stops.map((stop) => stop.offset), 1])).sort(
        (a, b) => a - b,
    );
    const appendVertex = (
        localX: number,
        localY: number,
        color: [number, number, number, number],
    ) => {
        output.push(
            ((x - radius + localX) / canvasWidth) * 2 - 1,
            1 - ((y - radius + localY) / canvasHeight) * 2,
            ...color,
            localX,
            localY,
            size,
            size,
            radius,
            RADIAL_GRADIENT_EFFECT,
        );
    };
    for (let ring = 1; ring < offsets.length; ring++) {
        const innerOffset = offsets[ring - 1];
        const outerOffset = offsets[ring];
        const innerRadius = radius * innerOffset;
        const outerRadius = outerOffset === 1 ? radius * segmentPadding : radius * outerOffset;
        const innerColor = nativeGradientColorAt(gradient.stops, innerOffset);
        const outerColor = nativeGradientColorAt(gradient.stops, outerOffset);
        for (let segment = 0; segment < RADIAL_GRADIENT_SEGMENTS; segment++) {
            const startAngle = (2 * Math.PI * segment) / RADIAL_GRADIENT_SEGMENTS;
            const endAngle = (2 * Math.PI * (segment + 1)) / RADIAL_GRADIENT_SEGMENTS;
            const innerStartX = radius + innerRadius * Math.cos(startAngle);
            const innerStartY = radius + innerRadius * Math.sin(startAngle);
            const outerStartX = radius + outerRadius * Math.cos(startAngle);
            const outerStartY = radius + outerRadius * Math.sin(startAngle);
            const outerEndX = radius + outerRadius * Math.cos(endAngle);
            const outerEndY = radius + outerRadius * Math.sin(endAngle);
            const innerEndX = radius + innerRadius * Math.cos(endAngle);
            const innerEndY = radius + innerRadius * Math.sin(endAngle);
            appendVertex(innerStartX, innerStartY, innerColor);
            appendVertex(outerStartX, outerStartY, outerColor);
            appendVertex(outerEndX, outerEndY, outerColor);
            appendVertex(innerStartX, innerStartY, innerColor);
            appendVertex(outerEndX, outerEndY, outerColor);
            appendVertex(innerEndX, innerEndY, innerColor);
        }
    }
}

function appendProgressCircle(
    vertices: number[],
    x: number,
    y: number,
    diameter: number,
    strokeWidth: number,
    capRadius: number,
    ratio: number,
    color: [number, number, number, number],
    canvasWidth: number,
    canvasHeight: number,
): void {
    if (diameter <= 0 || ratio <= 0) return;
    const start = vertices.length;
    appendRoundedRect(
        vertices,
        x,
        y,
        diameter,
        diameter,
        0,
        color,
        canvasWidth,
        canvasHeight,
        false,
        1,
        diameter,
        0,
        0,
        'rounded',
    );
    for (let i = start; i < vertices.length; i += FLOATS_PER_VERTEX) {
        // The circular-progress shader stores cap radius, stroke width and ratio in these fields.
        vertices[i + 9] = capRadius;
        vertices[i + 10] = strokeWidth;
        vertices[i + 11] = -1000 - ratio;
    }
}

function appendStroke(
    vertices: number[],
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
    props: Record<string, unknown>,
    canvasWidth: number,
    canvasHeight: number,
) {
    if (typeof props.stroke !== 'string' || !props.stroke) return;
    const strokeWidth = props.strokeWidth === undefined ? 1 : props.strokeWidth;
    if (typeof strokeWidth !== 'number' || !Number.isFinite(strokeWidth) || strokeWidth <= 0) {
        throw new RangeError('Stroke width must be a positive finite number.');
    }
    const half = strokeWidth / 2;
    const clampedRadius = Math.max(0, Math.min(radius, width / 2, height / 2));
    appendRoundedRect(
        vertices,
        x - half,
        y - half,
        width + strokeWidth,
        height + strokeWidth,
        clampedRadius > 0 ? clampedRadius + half : 0,
        colorToRgba(props.stroke),
        canvasWidth,
        canvasHeight,
        false,
        1,
        width + strokeWidth,
        0,
        strokeWidth,
    );
}

export function createNativeCanvasFrame(
    nodes: NativeCanvasNode[],
    canvasWidth: number,
    canvasHeight: number,
    pressedKey: string | null = null,
    switchValues: Readonly<Record<string, boolean>> = {},
    sliderValues: Readonly<Record<string, number>> = {},
    choiceValues: Readonly<Record<string, string | string[]>> = {},
    choiceLabelWidths: Readonly<Record<string, number>> = {},
    closedAlerts: ReadonlySet<string> = new Set(),
    closeAlert?: (key: string, callback?: () => void) => void,
    hover?: { key: string; value: number; velocity: number },
): NativeCanvasFrame {
    if (!(canvasWidth > 0) || !(canvasHeight > 0)) {
        return {
            vertices: new Float32Array(),
            vertexCount: 0,
            batches: [],
            textLayers: [],
            images: [],
            buttons: [],
            inputs: [],
            dropdowns: [],
            datePickers: [],
            switches: [],
            sliders: [],
            choices: [],
            choiceLabels: [],
            alerts: [],
        };
    }

    const vertices: number[] = [];
    const textLayers: NativeTextLayer[] = [];
    const images: NativeImageLayer[] = [];
    const buttons: NativeButtonHitRegion[] = [];
    const inputs: NativeInputLayer[] = [];
    const dropdowns: NativeDropdownLayer[] = [];
    const datePickers: NativeDatePickerLayer[] = [];
    const switches: NativeSwitchHitRegion[] = [];
    const sliders: NativeSliderHitRegion[] = [];
    const choices: NativeChoiceHitRegion[] = [];
    const choiceLabels = new Map<string, NativeChoiceLabelMeasurement>();
    const alerts: NativeAlertLayer[] = [];
    const lenses: NonNullable<NativeCanvasFrame['lenses']> = [];
    const batches: NativeCanvasFrame['batches'] = [];

    function drawIcon(
        name: string,
        x: number,
        y: number,
        size: number,
        color: string,
        stroke = 2,
        variant: 'outline' | 'solid' = 'outline',
    ) {
        if (stroke <= 0) throw new RangeError('Icon strokeWidth must be greater than zero.');
        const rgba = colorToRgba(color);
        const segment = (x1: number, y1: number, x2: number, y2: number) => {
            const length = Math.hypot(x2 - x1, y2 - y1) + stroke;
            appendRoundedRect(
                vertices,
                x + (x1 + x2 - length) / 2,
                y + (y1 + y2 - stroke) / 2,
                length,
                stroke,
                stroke / 2,
                rgba,
                canvasWidth,
                canvasHeight,
                false,
                1,
                length,
                Math.atan2(y2 - y1, x2 - x1),
                0,
                'rounded',
            );
        };
        const solid = variant === 'solid' ? nativeSolidIcon(name, size, stroke) : undefined;
        if (solid) {
            for (let i = 0; i < solid.rects.length; i++) {
                const rect = solid.rects[i];
                const previous = solid.rects[i - 1];
                const next = solid.rects[i + 1];
                const left =
                    previous?.y === rect.y
                        ? Math.min(1, (rect.x - previous.x - previous.width) / 2)
                        : 1;
                const right =
                    next?.y === rect.y ? Math.min(1, (next.x - rect.x - rect.width) / 2) : 1;
                appendRoundedRect(
                    vertices,
                    x + rect.x,
                    y + rect.y,
                    rect.width,
                    rect.height,
                    0,
                    rgba,
                    canvasWidth,
                    canvasHeight,
                    false,
                    1,
                    rect.width,
                    0,
                    0,
                    { left, right },
                );
            }
            for (const line of solid.strokes) segment(...line);
        } else nativeIconSegments(name, size, segment);
    }

    function drawNode(node: NativeCanvasNode, order: number) {
        const props = node.props;
        if (props._nativeHitOnly === true) return;
        const x = numberProp(props, 'x', 0);
        const y = numberProp(props, 'y', 0);
        if (
            node.type === 'tooltip' ||
            node.type === 'popover' ||
            node.type === 'scrollView' ||
            node.type === 'video' ||
            node.type === 'upload' ||
            node.transformedGroup
        )
            return;
        if (node.type === 'weapon') {
            throw new Error('<Weapon> must be used inside <Character>.');
        }
        if (node.type === 'datePicker') {
            validateDateBounds(props.minDate, props.maxDate);
            datePickers.push({
                key: node.key,
                order,
                hidden: node.hidden === true || props.visible === false,
                ariaLabel: accessibleLabel(props, stringProp(props, 'placeholder', 'Select date')),
                x,
                y,
                width: numberProp(props, 'width', 200),
                height: numberProp(props, 'height', 36),
                value: optionalStringProp(props, 'value'),
                defaultValue: optionalStringProp(props, 'defaultValue') ?? '',
                placeholder: stringProp(props, 'placeholder', 'Select date'),
                minDate: optionalStringProp(props, 'minDate'),
                maxDate: optionalStringProp(props, 'maxDate'),
                disabled: props.disabled === true,
                fontSize: numberProp(props, 'fontSize', 14),
                color: stringProp(props, 'color', '#333333'),
                backgroundColor: stringProp(props, 'bgColor', '#ffffff'),
                borderColor: stringProp(props, 'borderColor', '#d9d9d9'),
                focusBorderColor: stringProp(props, 'focusBorderColor', '#1677ff'),
                borderRadius: numberProp(props, 'borderRadius', 4),
                placeholderColor: stringProp(props, 'placeholderColor', '#999999'),
                onChange:
                    typeof props.onChange === 'function'
                        ? (props.onChange as (value: string) => void)
                        : undefined,
                onFocus:
                    typeof props.onFocus === 'function' ? (props.onFocus as () => void) : undefined,
                onBlur:
                    typeof props.onBlur === 'function' ? (props.onBlur as () => void) : undefined,
            });
            return;
        }
        if (node.type === 'dropdown') {
            const metrics = dropdownMetrics(props);
            dropdowns.push({
                key: node.key,
                order,
                hidden: node.hidden === true || props.visible === false,
                ariaLabel: accessibleLabel(props, stringProp(props, 'placeholder', 'Select')),
                x,
                y,
                width: numberProp(props, 'width', 200),
                height: numberProp(props, 'height', 36),
                options: metrics.options,
                value: optionalStringProp(props, 'value'),
                defaultValue: optionalStringProp(props, 'defaultValue') ?? '',
                placeholder: stringProp(props, 'placeholder', 'Select...'),
                searchable: props.searchable === true,
                clearable: props.clearable === true,
                disabled: props.disabled === true,
                maxVisibleOptions:
                    typeof props.maxVisibleOptions === 'number'
                        ? props.maxVisibleOptions
                        : undefined,
                fontSize: numberProp(props, 'fontSize', 14),
                color: stringProp(props, 'color', '#333333'),
                backgroundColor: stringProp(props, 'bgColor', '#ffffff'),
                borderColor: stringProp(props, 'borderColor', '#d9d9d9'),
                focusBorderColor: stringProp(props, 'focusBorderColor', '#1677ff'),
                borderRadius: numberProp(props, 'borderRadius', 4),
                placeholderColor: stringProp(props, '_placeholderColor', '#999999'),
                optionBackground: stringProp(props, '_optionBackground', '#ffffff'),
                optionBorder: stringProp(props, '_optionBorder', '#f0f0f0'),
                disabledColor: stringProp(props, '_disabledColor', '#aaaaaa'),
                onChange:
                    typeof props.onChange === 'function'
                        ? (props.onChange as (value: string) => void)
                        : undefined,
            });
            return;
        }
        if (node.type === 'textarea') {
            inputs.push(createInputLayer(node, x, y, numberProp(props, 'width', 200), order));
            return;
        }
        if (node.type === 'inputNumber') {
            inputs.push(createNumberInputLayer(node, x, y, numberProp(props, 'width', 200), order));
            return;
        }
        if (node.type === 'input' || node.type === 'glassInput') {
            const input = createInputLayer(node, x, y, numberProp(props, 'width', 200), order);
            if (node.type === 'glassInput' && !input.hidden) {
                input.borderRadius = numberProp(props, 'borderRadius', 4);
                const glassStart = vertices.length;
                appendRoundedRect(
                    vertices,
                    x,
                    y,
                    input.width,
                    input.height,
                    input.borderRadius,
                    colorToRgba('#ffffff30'),
                    canvasWidth,
                    canvasHeight,
                    true,
                    1,
                );
                applyGlassOptions(vertices, glassStart, props);
                input.backgroundColor = 'transparent';
                input.borderColor = stringProp(props, 'borderColor', 'transparent');
                input.focusBorderColor = stringProp(props, 'focusBorderColor', '#ffffffcc');
            }
            inputs.push(input);
            return;
        }
        if (node.hidden === true || props.visible === false) return;
        if (node.type === 'character') {
            const childWeapons = resolveCharacterWeaponChildren(node.children ?? []);
            const mergedWeapons = mergeCharacterWeapons(props.weapons, childWeapons);
            const characterProps =
                mergedWeapons === props.weapons ? props : { ...props, weapons: mergedWeapons };
            validateCharacter(characterProps);
            const character = characterProps as unknown as CharacterProps & {
                _characterTime?: number;
                _characterAnimationTime?: number;
            };
            const pose = characterPose(
                character.action ?? 'idle',
                character._characterTime ?? 0,
                character.direction ?? 'forward',
            );
            const root: Transform =
                character.facing === 'left'
                    ? [-1, 0, 0, 1, x + character.width, y]
                    : [1, 0, 0, 1, x, y];
            characterLayers(
                character.parts,
                pose,
                character.weapons,
                character.facing ?? 'right',
                character.animation,
                character._characterAnimationTime,
                character,
                character.combat,
                character.action,
            ).forEach(({ part, transforms }, index) => {
                let transform = root;
                for (const step of transforms) transform = multiplyTransform(transform, step);
                transform = multiplyTransform(transform, { x: -part.pivotX, y: -part.pivotY });
                images.push({
                    key: `${node.key}:part:${index}`,
                    order,
                    src: part.src,
                    x: 0,
                    y: 0,
                    width: part.width,
                    height: part.height,
                    objectFit: 'fill',
                    transform,
                    onError: character.onError,
                });
            });
            return;
        }
        if (node.type === 'image') {
            if (typeof props.src !== 'string' || !props.src) return;
            const width = numberProp(props, 'width', 0);
            const height = numberProp(props, 'height', 0);
            if (width <= 0 || height <= 0) return;
            const fit = props.objectFit ?? 'contain';
            if (
                fit !== 'contain' &&
                fit !== 'cover' &&
                fit !== 'fill' &&
                fit !== 'none' &&
                fit !== 'scale-down'
            ) {
                throw new RangeError(`Unsupported React Native Image objectFit "${String(fit)}".`);
            }
            images.push({
                key: node.key,
                order,
                src: props.src,
                x,
                y,
                width,
                height,
                objectFit: fit,
                objectPosition: resolveMediaObjectPosition(props.objectPosition),
                onError:
                    typeof props.onError === 'function'
                        ? (props.onError as (error: Error) => void)
                        : undefined,
            });
            if (typeof props.onClick === 'function') {
                buttons.push({
                    key: node.key,
                    order,
                    label: accessibleLabel(props, 'Image'),
                    x,
                    y,
                    width,
                    height,
                    disabled: false,
                    onClick: props.onClick as () => void,
                });
            }
            return;
        }
        if (node.type === 'pagination') {
            throw new Error('React Native Pagination must be expanded before rendering.');
        }
        if (node.type === 'counter') {
            throw new Error('React Native Counter must be expanded before rendering.');
        }
        if (node.type === 'alert') {
            validateAlert(props);
            const stateKey = node.stateKey ?? node.key;
            if (closedAlerts.has(stateKey)) return;
            const type: AlertType =
                props.type === 'success' || props.type === 'warning' || props.type === 'error'
                    ? props.type
                    : 'info';
            const colors = alertColors[type];
            const { width, height } = alertSize(props);
            const radius = Math.min(6, width / 2, height / 2);
            const border = stringProp(props, '_alertBorder', colors.border);
            const background = stringProp(props, 'backgroundColor', colors.background);
            const icon = stringProp(props, '_alertIcon', colors.icon);
            appendRoundedRect(
                vertices,
                x,
                y,
                width,
                height,
                radius,
                colorToRgba(border),
                canvasWidth,
                canvasHeight,
                false,
                1,
            );
            appendRoundedRect(
                vertices,
                x + 1,
                y + 1,
                width - 2,
                height - 2,
                Math.max(0, radius - 1),
                colorToRgba(background),
                canvasWidth,
                canvasHeight,
                false,
                1,
            );
            const addAlertText = (
                key: string,
                text: string,
                textX: number,
                textY: number,
                textWidth: number,
                textHeight: number,
                fontSize: number,
                color: string,
                options: Partial<NativeTextLayer> = {},
            ) => {
                if (textWidth <= 0 || textHeight <= 0) return;
                textLayers.push({
                    key: `${stateKey}:${key}`,
                    text,
                    x: textX,
                    y: textY,
                    width: textWidth,
                    height: textHeight,
                    fontSize,
                    fontFamily: 'sans-serif',
                    color,
                    textAlign: 'left',
                    fontWeight: 'normal',
                    button: false,
                    accessibilityHidden: true,
                    ...options,
                });
            };
            const textWidth = Math.max(0, width - 48 - (props.closable ? 32 : 12));
            const title = props.title;
            const description = typeof props.description === 'string' ? props.description : '';
            const iconSize = Math.min(20, width - 12, height - 12);
            if (iconSize > 0)
                drawIcon(
                    type === 'success' ? 'check' : type === 'error' ? 'close' : type,
                    x + 12,
                    y + 12,
                    iconSize,
                    icon,
                );
            addAlertText(
                'title',
                title,
                x + 40,
                y + 13,
                textWidth,
                Math.min(18, height - 13),
                14,
                stringProp(props, 'color', '#333333'),
                { fontWeight: '600', numberOfLines: 1 },
            );
            const lines = Math.floor(Math.max(0, height - 38) / 17);
            if (description && lines > 0) {
                addAlertText(
                    'description',
                    description,
                    x + 40,
                    y + 36,
                    textWidth,
                    lines * 17,
                    13,
                    stringProp(props, 'color', '#333333'),
                    { numberOfLines: lines, lineHeight: 17 },
                );
            }
            alerts.push({
                key: stateKey,
                order,
                text: [title, description].filter(Boolean).join('. '),
                assertive: type === 'warning' || type === 'error',
                x,
                y,
                width,
                height,
            });
            if (props.closable === true) {
                const bounds = alertCloseBounds(props);
                const onClose = props.onClose;
                drawIcon(
                    'close',
                    x + bounds.x + (bounds.width - 14) / 2,
                    y + bounds.y + (bounds.height - 14) / 2,
                    14,
                    icon,
                );
                buttons.push({
                    key: `alert-close:${stateKey}`,
                    order,
                    label: stringProp(props, 'closeLabel', 'Close alert'),
                    x: x + bounds.x,
                    y: y + bounds.y,
                    width: bounds.width,
                    height: bounds.height,
                    disabled: false,
                    onClick: () =>
                        closeAlert?.(
                            stateKey,
                            typeof onClose === 'function' ? () => onClose() : undefined,
                        ),
                });
            }
            return;
        }
        if (node.type === 'switch' || node.type === 'glassSwitch') {
            const glass = node.type === 'glassSwitch';
            if (!glass) {
                validateSwitchText(props.onText, props.offText);
                validateSwitchIcons(props.onIcon, props.offIcon);
            }
            const width = numberProp(props, 'width', SWITCH_WIDTH);
            const height = numberProp(props, 'height', SWITCH_HEIGHT);
            const controlled = typeof props.checked === 'boolean';
            const checked = controlled
                ? props.checked === true
                : (switchValues[node.key] ?? props.defaultChecked === true);
            const trackStart = vertices.length;
            appendRoundedRect(
                vertices,
                x,
                y,
                width,
                height,
                height / 2,
                glass && checked
                    ? glassTrackColor(
                          stringProp(
                              props,
                              '_glassOnColor',
                              nativeThemeTokens.base['--canvas-ui-switch-on'],
                          ),
                      )
                    : colorToRgba(
                          glass
                              ? '#505a6938'
                              : stringProp(
                                    props,
                                    checked ? 'onColor' : 'offColor',
                                    checked ? '#1677ff' : '#d9d9d9',
                                ),
                      ),
                canvasWidth,
                canvasHeight,
                glass && props.frosted === true,
                1,
            );
            if (glass) applyGlassOptions(vertices, trackStart, { frosted: props.frosted });
            const thumbSize = Math.max(1, Math.min(width, height) - 6);
            if (glass)
                lenses.push({
                    key: node.stateKey ?? node.key,
                    offset: vertices.length,
                    target: checked ? 1 : 0,
                    step: (2 * (width - height)) / canvasWidth,
                });
            const glassStart = vertices.length;
            appendRoundedRect(
                vertices,
                x + (checked ? width - thumbSize - 3 : 3),
                y + (height - thumbSize) / 2,
                thumbSize,
                thumbSize,
                thumbSize / 2,
                colorToRgba(glass ? '#ffffff99' : stringProp(props, 'thumbColor', '#ffffff')),
                canvasWidth,
                canvasHeight,
                glass,
                1,
            );
            if (glass) applyGlassOptions(vertices, glassStart, { ...props, frosted: false });
            if (!glass) {
                const text = checked ? props.onText : props.offText;
                const icon = checked ? props.onIcon : props.offIcon;
                const bounds = switchTextBounds(width, height, checked);
                const iconSize = switchIconSize(bounds.width, height);
                const color = checked
                    ? stringProp(props, '_switchOnTextColor', '#ffffff')
                    : stringProp(props, '_switchOffTextColor', '#333333');
                if (typeof icon === 'string' && iconSize > 0) {
                    drawIcon(
                        icon,
                        x + bounds.x + (bounds.width - iconSize) / 2,
                        y + (height - iconSize) / 2,
                        iconSize,
                        color,
                        1.5,
                    );
                } else if (
                    icon === undefined &&
                    typeof text === 'string' &&
                    text &&
                    bounds.width > 0 &&
                    bounds.fontSize > 0
                ) {
                    textLayers.push({
                        key: `${node.key}:switch-text`,
                        text,
                        x: x + bounds.x,
                        y,
                        width: bounds.width,
                        height,
                        fontSize: bounds.fontSize,
                        fontFamily: 'sans-serif',
                        color,
                        textAlign: 'center',
                        fontWeight: 'normal',
                        button: false,
                        centerVertically: true,
                        numberOfLines: 1,
                        ellipsizeMode: 'clip',
                        accessibilityHidden: true,
                    });
                }
            }
            switches.push({
                key: node.key,
                order,
                label: accessibleLabel(props, 'Switch'),
                x,
                y,
                width,
                height,
                checked,
                controlled,
                disabled: props.disabled === true,
                onChange:
                    typeof props.onChange === 'function'
                        ? (props.onChange as (checked: boolean) => void)
                        : undefined,
            });
            return;
        }
        if (node.type === 'circle') {
            const radius = numberProp(props, 'radius', 10);
            const gradient = nativeConicGradient(props.color);
            const radialGradient = nativeRadialGradient(props.color);
            if (radialGradient) {
                appendRadialCircle(
                    vertices,
                    x,
                    y,
                    radius,
                    radialGradient,
                    canvasWidth,
                    canvasHeight,
                );
            } else if (gradient) {
                appendConicCircle(vertices, x, y, radius, gradient, canvasWidth, canvasHeight);
            } else {
                appendRoundedRect(
                    vertices,
                    x - radius,
                    y - radius,
                    radius * 2,
                    radius * 2,
                    radius,
                    colorToRgba(stringProp(props, 'color', '#e74c3c')),
                    canvasWidth,
                    canvasHeight,
                    false,
                    1,
                );
            }
            appendStroke(
                vertices,
                x - radius,
                y - radius,
                radius * 2,
                radius * 2,
                radius,
                props,
                canvasWidth,
                canvasHeight,
            );
            return;
        }
        if (node.type === 'icon') {
            const size = numberProp(props, 'size', 24);
            const name = stringProp(props, 'name', 'icon');
            let iconX = x;
            if (typeof props._tabLabel === 'string') {
                const fontSize = 14;
                const labelKey = JSON.stringify([props._tabLabel, fontSize]);
                choiceLabels.set(labelKey, { key: labelKey, text: props._tabLabel, fontSize });
                const textWidth =
                    choiceLabelWidths[labelKey] ??
                    estimateTextWidth(props._tabLabel, `${fontSize}px sans-serif`);
                const width = numberProp(props, '_tabWidth', 0);
                iconX += tabIconStart(
                    width,
                    size,
                    Math.min(textWidth, Math.max(0, width - size - 24)),
                );
            }
            const variant = props.variant ?? 'outline';
            if (variant !== 'outline' && variant !== 'solid')
                throw new TypeError(`Unknown Canvas UI icon variant: ${String(variant)}.`);
            drawIcon(
                name,
                iconX,
                y,
                size,
                stringProp(props, 'color', '#333333'),
                numberProp(props, 'strokeWidth', 2),
                variant,
            );
            if (typeof props.onClick === 'function') {
                buttons.push({
                    key: node.key,
                    order,
                    label: accessibleLabel(props, name),
                    x,
                    y,
                    width: size,
                    height: size,
                    disabled: false,
                    onClick: props.onClick as () => void,
                });
            }
            return;
        }
        if (node.type === 'slider' || node.type === 'glassSlider') {
            const glass = node.type === 'glassSlider';
            const width = numberProp(props, 'width', 160);
            const height = numberProp(props, 'height', 32);
            const min = numberProp(props, 'min', 0);
            const max = numberProp(props, 'max', 100);
            const controlled = typeof props.value === 'number' && Number.isFinite(props.value);
            const value = controlled
                ? numberProp(props, 'value', min)
                : (sliderValues[node.key] ?? numberProp(props, 'defaultValue', min));
            const ratio = max <= min ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min)));
            const thumbRadius = Math.max(0, Math.min(8, height / 3, width / 2));
            const thumbX = x + thumbRadius + Math.max(0, width - thumbRadius * 2) * ratio;
            const inset = thumbRadius;
            const trackHeight = glass ? Math.min(10, height / 2) : 6;
            const trackStart = vertices.length;
            appendRoundedRect(
                vertices,
                x + inset,
                y + (height - trackHeight) / 2,
                width - inset * 2,
                trackHeight,
                trackHeight / 2,
                colorToRgba(stringProp(props, 'trackColor', glass ? '#505a6938' : '#f0f0f0')),
                canvasWidth,
                canvasHeight,
                glass && props.frosted === true,
                1,
            );
            if (glass && props.frosted === true)
                applyGlassOptions(vertices, trackStart, { frosted: true });
            appendRoundedRect(
                vertices,
                x + inset,
                y + (height - trackHeight) / 2,
                Math.max(0, thumbX - x - inset),
                trackHeight,
                trackHeight / 2,
                glass
                    ? glassTrackColor(
                          stringProp(
                              props,
                              '_glassActiveColor',
                              nativeThemeTokens.base['--canvas-ui-slider-active'],
                          ),
                      )
                    : colorToRgba(stringProp(props, 'activeColor', '#1677ff')),
                canvasWidth,
                canvasHeight,
                false,
                1,
            );
            if (!glass && thumbRadius > 0) {
                const outer = thumbRadius + 0.5;
                appendRoundedRect(
                    vertices,
                    thumbX - outer,
                    y + height / 2 - outer,
                    outer * 2,
                    outer * 2,
                    outer,
                    colorToRgba(stringProp(props, 'activeColor', '#1677ff')),
                    canvasWidth,
                    canvasHeight,
                    false,
                    1,
                );
            }
            const inner = glass ? thumbRadius : Math.max(0, thumbRadius - 0.5);
            const glassStart = vertices.length;
            appendRoundedRect(
                vertices,
                thumbX - inner,
                y + height / 2 - inner,
                inner * 2,
                inner * 2,
                inner,
                colorToRgba(stringProp(props, 'thumbColor', glass ? '#ffffff88' : '#ffffff')),
                canvasWidth,
                canvasHeight,
                glass,
                1,
            );
            if (glass) applyGlassOptions(vertices, glassStart, { ...props, frosted: false });
            sliders.push({
                key: node.key,
                order,
                label: accessibleLabel(props, 'Slider'),
                x,
                y,
                width,
                height,
                value,
                controlled,
                disabled: props.disabled === true || max <= min || width <= 0 || height <= 0,
                min,
                max,
                step: numberProp(props, 'step', 1),
                onChange:
                    typeof props.onChange === 'function'
                        ? (props.onChange as (value: number) => void)
                        : undefined,
            });
            return;
        }
        if (
            node.type === 'radio' ||
            node.type === 'checkbox' ||
            node.type === 'glassRadio' ||
            node.type === 'glassCheckbox'
        ) {
            if (
                !Array.isArray(props.options) ||
                props.options.some(
                    (option: unknown) =>
                        typeof option !== 'string' &&
                        (!option ||
                            typeof option !== 'object' ||
                            !('label' in option) ||
                            typeof option.label !== 'string' ||
                            !('value' in option) ||
                            typeof option.value !== 'string'),
                )
            ) {
                throw new TypeError(
                    'React Native choice options must contain strings or label/value objects.',
                );
            }
            const options = choiceOptions(props.options);
            const radio = node.type === 'radio' || node.type === 'glassRadio';
            const glass = node.type === 'glassRadio' || node.type === 'glassCheckbox';
            const horizontal = props.direction !== 'vertical';
            const gap = numberProp(props, 'gap', 12);
            const fontSize = numberProp(props, 'fontSize', 14);
            const optionHeight = numberProp(props, 'optionHeight', 28);
            if (gap < 0 || fontSize <= 0 || optionHeight <= 0) {
                throw new RangeError(
                    'React Native choice gap must be non-negative and fontSize and optionHeight must be positive.',
                );
            }
            const controlled = props.value !== undefined;
            const selectedValue = controlled
                ? props.value
                : (choiceValues[node.key] ?? props.defaultValue);
            if (
                selectedValue !== undefined &&
                (radio
                    ? typeof selectedValue !== 'string'
                    : !Array.isArray(selectedValue) ||
                      selectedValue.some((value) => typeof value !== 'string'))
            ) {
                throw new TypeError(
                    `React Native ${radio ? 'radio' : 'checkbox'} value has an invalid type.`,
                );
            }
            const selectedRadio = typeof selectedValue === 'string' ? selectedValue : undefined;
            const selectedCheckbox = Array.isArray(selectedValue) ? selectedValue : [];
            let offset = 0;
            options.forEach((option, index) => {
                const optionX = x + (horizontal ? offset : 0);
                const optionY = y + (horizontal ? 0 : offset);
                const labelKey = JSON.stringify([option.label, fontSize]);
                choiceLabels.set(labelKey, { key: labelKey, text: option.label, fontSize });
                const measuredWidth = choiceLabelWidths[labelKey];
                const optionWidth = horizontal
                    ? optionLayoutWidth(
                          option.label,
                          fontSize,
                          measuredWidth !== undefined
                              ? () => Math.ceil(measuredWidth) + 1
                              : (text, font) => estimateTextWidth(text, font) * 1.15,
                      )
                    : 200;
                const disabled = props.disabled === true || option.disabled === true;
                const selected = radio
                    ? selectedRadio === option.value
                    : selectedCheckbox.includes(option.value);
                const activeColor = stringProp(
                    props,
                    glass ? '_glassActiveColor' : 'activeColor',
                    glass ? nativeThemeTokens.base['--canvas-ui-choice-active'] : '#1677ff',
                );
                const disabledColor = stringProp(props, 'disabledColor', '#bfbfbf');
                const borderColor = disabled
                    ? disabledColor
                    : stringProp(props, 'borderColor', '#d9d9d9');
                const indicatorY = optionY + optionHeight / 2 - 8;
                const radius = radio ? 8 : 3;
                const glassStart = vertices.length;
                appendRoundedRect(
                    vertices,
                    optionX + 1,
                    indicatorY,
                    16,
                    16,
                    radius,
                    colorToRgba(glass ? '#ffffff44' : borderColor),
                    canvasWidth,
                    canvasHeight,
                    glass,
                    1,
                );
                if (glass) applyGlassOptions(vertices, glassStart, props);
                if (!glass) {
                    appendRoundedRect(
                        vertices,
                        optionX + 2,
                        indicatorY + 1,
                        14,
                        14,
                        Math.max(0, radius - 1),
                        colorToRgba(
                            disabled
                                ? stringProp(props, '_choiceDisabledBackground', '#f5f5f5')
                                : '#ffffff',
                        ),
                        canvasWidth,
                        canvasHeight,
                        false,
                        1,
                    );
                }
                if (selected && radio) {
                    appendRoundedRect(
                        vertices,
                        optionX + 5,
                        indicatorY + 4,
                        8,
                        8,
                        4,
                        colorToRgba(disabled ? disabledColor : activeColor),
                        canvasWidth,
                        canvasHeight,
                        false,
                        1,
                    );
                } else if (selected) {
                    const check = createTextLayer(
                        {
                            ...node,
                            props: {
                                text: '\u2713',
                                fontSize: 14,
                                fontWeight: 'bold',
                                color: disabled ? disabledColor : activeColor,
                                textAlign: 'center',
                            },
                        },
                        optionX + 1,
                        indicatorY,
                        16,
                        16,
                        false,
                        false,
                    );
                    if (check)
                        textLayers.push({
                            ...check,
                            key: `${node.key}:check:${index}`,
                            button: true,
                        });
                }
                const label = createTextLayer(
                    {
                        ...node,
                        props: {
                            text: option.label,
                            fontSize,
                            color: disabled ? disabledColor : stringProp(props, 'color', '#333333'),
                        },
                    },
                    optionX + 23,
                    optionY,
                    Math.max(0, optionWidth - 23),
                    optionHeight,
                    false,
                    false,
                );
                if (label)
                    textLayers.push({
                        ...label,
                        key: `${node.key}:option:${index}`,
                        button: true,
                    });
                const base = {
                    key: node.key,
                    order,
                    label: accessibleLabel(props, '')
                        ? `${accessibleLabel(props, '')}: ${option.label}`
                        : option.label,
                    index,
                    option,
                    x: optionX,
                    y: optionY,
                    width: optionWidth,
                    height: optionHeight,
                    disabled,
                    controlled,
                };
                if (radio) {
                    choices.push({
                        ...base,
                        kind: 'radio',
                        selected: selectedRadio,
                        onChange:
                            typeof props.onChange === 'function'
                                ? (props.onChange as (value: string) => void)
                                : undefined,
                    });
                } else {
                    choices.push({
                        ...base,
                        kind: 'checkbox',
                        selected: selectedCheckbox,
                        onChange:
                            typeof props.onChange === 'function'
                                ? (props.onChange as (value: string[]) => void)
                                : undefined,
                    });
                }
                offset += (horizontal ? optionWidth : optionHeight) + gap;
            });
            return;
        }
        if (node.type === 'progress') {
            if (props.type !== undefined && props.type !== 'line' && props.type !== 'circle')
                throw new TypeError(`Unknown Progress type: ${String(props.type)}.`);
            if (props.type === 'circle') {
                const geometry = circleProgressGeometry(props);
                const { width, height, diameter, strokeWidth, capRadius, fontSize } = geometry;
                const ratio = progressRatio(props.value, props.min, props.max);
                const left = x + geometry.x;
                const top = y + geometry.y;
                appendProgressCircle(
                    vertices,
                    left,
                    top,
                    diameter,
                    strokeWidth,
                    capRadius,
                    1,
                    colorToRgba(stringProp(props, 'trackColor', '#f0f0f0')),
                    canvasWidth,
                    canvasHeight,
                );
                appendProgressCircle(
                    vertices,
                    left,
                    top,
                    diameter,
                    strokeWidth,
                    capRadius,
                    ratio,
                    colorToRgba(stringProp(props, 'color', '#1677ff')),
                    canvasWidth,
                    canvasHeight,
                );
                if (props.showText && diameter > 0) {
                    const label = createTextLayer(
                        {
                            ...node,
                            props: {
                                ...props,
                                color: stringProp(props, 'textColor', '#333333'),
                                fontSize,
                                textAlign: 'center',
                                text: `${Math.round(ratio * 100)}%`,
                            },
                        },
                        x,
                        y + (height - fontSize) / 2,
                        width,
                        fontSize,
                        false,
                        false,
                    );
                    if (label) textLayers.push(label);
                }
                return;
            }
            const width = numberProp(props, 'width', 200);
            const height = numberProp(props, 'height', 12);
            const ratio = progressRatio(props.value, props.min, props.max);
            const radius = Math.max(
                0,
                Math.min(numberProp(props, 'borderRadius', height / 2), height / 2, width / 2),
            );
            appendRoundedRect(
                vertices,
                x,
                y,
                width,
                height,
                radius,
                colorToRgba(stringProp(props, 'trackColor', '#f0f0f0')),
                canvasWidth,
                canvasHeight,
                false,
                1,
            );
            appendRoundedRect(
                vertices,
                x,
                y,
                width,
                height,
                radius,
                colorToRgba(stringProp(props, 'color', '#1677ff')),
                canvasWidth,
                canvasHeight,
                false,
                1,
                width * ratio,
            );
            if (props.showText) {
                const fontSize = Math.max(10, height);
                const label = createTextLayer(
                    {
                        ...node,
                        props: {
                            ...props,
                            color: stringProp(props, 'textColor', '#333333'),
                            fontSize,
                            text: `${Math.round(ratio * 100)}%`,
                        },
                    },
                    x + width + 8,
                    y + (height - fontSize) / 2,
                    50,
                    fontSize,
                    false,
                    false,
                );
                if (label) textLayers.push(label);
            }
            return;
        }
        if (
            node.type === 'dialog' ||
            node.type === 'glassCard' ||
            node.type === 'customDraw' ||
            node.type === 'canvasView'
        ) {
            const width = numberProp(
                props,
                'width',
                node.type === 'dialog' ? 320 : node.type === 'glassCard' ? 300 : 200,
            );
            const height = numberProp(
                props,
                'height',
                node.type === 'dialog' ? 160 : node.type === 'glassCard' ? 180 : 40,
            );
            const glassStart = vertices.length;
            appendRoundedRect(
                vertices,
                x,
                y,
                width,
                height,
                numberProp(
                    props,
                    'borderRadius',
                    node.type === 'glassCard' ? 18 : node.type === 'dialog' ? 16 : 8,
                ),
                colorToRgba(
                    stringProp(
                        props,
                        'backgroundColor',
                        node.type === 'glassCard' ? '#ffffff20' : '#ffffff',
                    ),
                ),
                canvasWidth,
                canvasHeight,
                node.type === 'glassCard',
                1,
            );
            if (node.type === 'glassCard') applyGlassOptions(vertices, glassStart, props);
            const label = createTextLayer(
                node,
                x + 12,
                y + 10,
                Math.max(0, width - 24),
                Math.max(20, height - 20),
                false,
                false,
            );
            if (label) textLayers.push(label);
            return;
        }
        const glassButton = node.type === 'glassButton';
        const button = node.type === 'button' || glassButton;
        const width = numberProp(
            props,
            'width',
            node.type === 'text' ? numberProp(props, '_availableWidth', 100) : button ? 120 : 100,
        );
        const height = numberProp(
            props,
            'height',
            node.type === 'text' ? numberProp(props, '_availableHeight', 40) : 40,
        );
        const pressed = button && pressedKey === node.key;
        if (
            props._glass === true &&
            typeof props._glassPosition === 'number' &&
            width > 0 &&
            height > 0
        ) {
            lenses.push({
                key: node.key,
                offset: vertices.length,
                target: props._glassPosition,
                dragging: props._glassDragging === true,
                step: (2 * numberProp(props, '_glassStep', width)) / canvasWidth,
            });
        }
        const motion =
            glassButton && !pressed && !props.disabled && hover?.key === node.key
                ? hover
                : undefined;
        const wobble = motion ? Math.max(-1, Math.min(1, motion.velocity / 8)) * 0.025 : 0;
        const growX = motion ? width * (motion.value * 0.08 + wobble) : 0;
        const growY = motion ? height * (motion.value * 0.18 - wobble) : 0;

        if (node.type !== 'text') {
            const neutralPagination =
                button && props._paginationButton === true && props._paginationSelected !== true;
            const buttonBackground = neutralPagination
                ? nativeThemeTokens.base['--canvas-ui-dropdown-background']
                : DEFAULT_BUTTON_COLOR;
            const rectGradient =
                node.type === 'rect' ? nativeRectGradient(props.color, width, height) : undefined;
            const derivedPressedColor =
                button &&
                !glassButton &&
                pressed &&
                !props.disabled &&
                props.pressedBackgroundColor === undefined
                    ? colorToRgba(stringProp(props, 'backgroundColor', buttonBackground))
                    : undefined;
            if (derivedPressedColor) {
                derivedPressedColor[0] *= 0.82;
                derivedPressedColor[1] *= 0.82;
                derivedPressedColor[2] *= 0.82;
            }
            const color = glassButton
                ? colorToRgba(
                      props.disabled === true ? '#ffffff12' : pressed ? '#ffffff50' : '#ffffff24',
                  )
                : button
                  ? (derivedPressedColor ??
                    colorToRgba(
                        pressed && !props.disabled
                            ? stringProp(
                                  props,
                                  'pressedBackgroundColor',
                                  neutralPagination ? buttonBackground : PRESSED_BUTTON_COLOR,
                              )
                            : stringProp(props, 'backgroundColor', buttonBackground),
                    ))
                  : (rectGradient?.stops[0].color ??
                    colorToRgba(stringProp(props, 'color', DEFAULT_RECT_COLOR)));
            const radius = numberProp(
                props,
                button ? 'borderRadius' : 'radius',
                glassButton ? height / 2 : button ? 6 : 0,
            );
            const glassStart = vertices.length;
            appendRoundedRect(
                vertices,
                x - growX / 2,
                y - growY / 2 - (motion?.value ?? 0),
                width + growX,
                height + growY,
                radius + growY / 2,
                color,
                canvasWidth,
                canvasHeight,
                glassButton || props._glass === true,
                glassButton && pressed ? 0.975 : 1,
                width,
                0,
                0,
                undefined,
                rectGradient,
            );
            if (glassButton || props._glass === true)
                applyGlassOptions(vertices, glassStart, props);
            if (
                node.type === 'rect' ||
                (node.type === 'button' && (props.borderColor || neutralPagination))
            ) {
                appendStroke(
                    vertices,
                    x,
                    y,
                    width,
                    height,
                    radius,
                    node.type === 'button'
                        ? {
                              stroke:
                                  props.borderColor ??
                                  nativeThemeTokens.base['--canvas-ui-dropdown-border'],
                          }
                        : props,
                    canvasWidth,
                    canvasHeight,
                );
            }
        }

        if (button) {
            buttons.push({
                glass: glassButton,
                glassTab: node.glassTab,
                ...(props._radio === true ? { radio: true, checked: props._checked === true } : {}),
                key: node.key,
                order,
                label: accessibleLabel(props, String(props.text || props.children || 'Button')),
                x,
                y,
                width,
                height,
                disabled: props.disabled === true,
                onClick:
                    typeof props.onClick === 'function' ? (props.onClick as () => void) : undefined,
            });
        }

        const padding = numberProp(props, '_labelPadding', 0);
        const rightPadding = numberProp(props, '_labelRightPadding', padding ? 12 : 0);
        const label = createTextLayer(
            node,
            x + padding,
            y,
            Math.max(0, width - padding - rightPadding),
            height,
            button,
            glassButton,
        );
        if (label) textLayers.push(label);
        if (node.type === 'text' && label && typeof props.onClick === 'function') {
            buttons.push({
                key: node.key,
                order,
                label: accessibleLabel(props, label.text),
                x,
                y,
                width,
                height,
                disabled: false,
                onClick: props.onClick as () => void,
            });
        }
    }

    nodes.forEach((node, order) => {
        const transform = node.transform;
        const starts = {
            vertices: vertices.length,
            text: textLayers.length,
            images: images.length,
            buttons: buttons.length,
            inputs: inputs.length,
            dropdowns: dropdowns.length,
            datePickers: datePickers.length,
            switches: switches.length,
            sliders: sliders.length,
            choices: choices.length,
            alerts: alerts.length,
            lenses: lenses.length,
        };
        drawNode(node, order);
        if (vertices.length > starts.vertices) {
            const count = (vertices.length - starts.vertices) / FLOATS_PER_VERTEX;
            const previous = batches[batches.length - 1];
            if (previous && previous.clip === node.clip) previous.count += count;
            else {
                batches.push({
                    start: starts.vertices / FLOATS_PER_VERTEX,
                    count,
                    clip: node.clip,
                });
            }
        }
        if (transform) {
            for (let i = starts.vertices; i < vertices.length; i += FLOATS_PER_VERTEX) {
                const point = nativePoint(
                    ((vertices[i] + 1) * canvasWidth) / 2,
                    ((1 - vertices[i + 1]) * canvasHeight) / 2,
                    transform,
                );
                vertices[i] = (point.x / canvasWidth) * 2 - 1;
                vertices[i + 1] = 1 - (point.y / canvasHeight) * 2;
                if (vertices[i + 11] > 0.5) vertices[i + 11] += 1;
            }
        }
        const attach = (layers: NativeTransformed[], start: number) => {
            for (let i = start; i < layers.length; i++) {
                if (transform) {
                    const childTransform = layers[i].transform;
                    layers[i].transform = childTransform
                        ? composeNativeTransforms(transform, childTransform)
                        : transform;
                }
                if (node.clip) layers[i].clip = node.clip;
            }
        };
        attach(textLayers, starts.text);
        attach(images, starts.images);
        attach(buttons, starts.buttons);
        attach(inputs, starts.inputs);
        attach(dropdowns, starts.dropdowns);
        attach(datePickers, starts.datePickers);
        attach(switches, starts.switches);
        attach(sliders, starts.sliders);
        attach(choices, starts.choices);
        attach(alerts, starts.alerts);
        if (transform) {
            const [a, b] = transform;
            for (let i = starts.lenses; i < lenses.length; i++) {
                const lens = lenses[i];
                lens.stepY = (-lens.step * canvasWidth * b) / canvasHeight;
                lens.step *= a;
                lens.axisX = (2 * a) / canvasWidth;
                lens.axisY = (-2 * b) / canvasHeight;
            }
        }
    });

    const vertexBuffer = new Float32Array(vertices);
    if (vertexBuffer.length % FLOATS_PER_VERTEX !== 0) {
        throw new Error('Invalid React Native WebGPU vertex data.');
    }
    return {
        vertices: vertexBuffer,
        vertexCount: vertexBuffer.length / FLOATS_PER_VERTEX,
        batches,
        lenses,
        textLayers,
        images,
        buttons,
        inputs,
        dropdowns,
        datePickers,
        switches,
        sliders,
        choices,
        choiceLabels: [...choiceLabels.values()],
        alerts,
    };
}

export function hitTestNativeButton(
    buttons: NativeButtonHitRegion[],
    x: number,
    y: number,
): NativeButtonHitRegion | null {
    for (let index = buttons.length - 1; index >= 0; index--) {
        const button = buttons[index];
        const point = nativeLocalPoint(x, y, button.transform);
        if (
            !button.disabled &&
            nativePointInsideClip(button.clip, x, y) &&
            point &&
            point.x >= button.x &&
            point.x <= button.x + button.width &&
            point.y >= button.y &&
            point.y <= button.y + button.height
        ) {
            return button;
        }
    }
    return null;
}

export function hitTestNativeSwitch(
    switches: NativeSwitchHitRegion[],
    x: number,
    y: number,
): NativeSwitchHitRegion | null {
    for (let index = switches.length - 1; index >= 0; index--) {
        const toggle = switches[index];
        const point = nativeLocalPoint(x, y, toggle.transform);
        if (
            !toggle.disabled &&
            nativePointInsideClip(toggle.clip, x, y) &&
            point &&
            point.x >= toggle.x &&
            point.x <= toggle.x + toggle.width &&
            point.y >= toggle.y &&
            point.y <= toggle.y + toggle.height
        ) {
            return toggle;
        }
    }
    return null;
}

export function isInsideNativeInput(inputs: NativeInputLayer[], x: number, y: number): boolean {
    return inputs.some((input) => {
        const point = nativeLocalPoint(x, y, input.transform);
        return (
            !input.hidden &&
            nativePointInsideClip(input.clip, x, y) &&
            point !== null &&
            point.x >= input.x &&
            point.x <= input.x + input.width &&
            point.y >= input.y &&
            point.y <= input.y + input.height
        );
    });
}

export function hitTestNativeSlider(
    sliders: NativeSliderHitRegion[],
    x: number,
    y: number,
): NativeSliderHitRegion | null {
    for (let index = sliders.length - 1; index >= 0; index--) {
        const slider = sliders[index];
        const point = nativeLocalPoint(x, y, slider.transform);
        if (
            !slider.disabled &&
            nativePointInsideClip(slider.clip, x, y) &&
            point &&
            point.x >= slider.x &&
            point.x <= slider.x + slider.width &&
            point.y >= slider.y &&
            point.y <= slider.y + slider.height
        ) {
            return slider;
        }
    }
    return null;
}

export function nativeSliderValueAt(
    slider: NativeSliderHitRegion,
    x: number,
    y?: number,
): number | undefined {
    const point = y === undefined ? { x } : nativeLocalPoint(x, y, slider.transform);
    if (!point) return undefined;
    return sliderValueAt(
        { min: slider.min, max: slider.max, step: slider.step, height: slider.height },
        slider.width,
        point.x - slider.x,
    );
}

export function hitTestNativeChoice(
    choices: NativeChoiceHitRegion[],
    x: number,
    y: number,
): NativeChoiceHitRegion | null {
    for (let index = choices.length - 1; index >= 0; index--) {
        const choice = choices[index];
        const point = nativeLocalPoint(x, y, choice.transform);
        if (
            !choice.disabled &&
            nativePointInsideClip(choice.clip, x, y) &&
            point &&
            point.x >= choice.x &&
            point.x <= choice.x + choice.width &&
            point.y >= choice.y &&
            point.y <= choice.y + choice.height
        ) {
            return choice;
        }
    }
    return null;
}

export function nativePointInsideClip(clip: NativeClip | undefined, x: number, y: number): boolean {
    return (
        !clip ||
        (clip.width > 0 &&
            clip.height > 0 &&
            x >= clip.x &&
            x <= clip.x + clip.width &&
            y >= clip.y &&
            y <= clip.y + clip.height)
    );
}
