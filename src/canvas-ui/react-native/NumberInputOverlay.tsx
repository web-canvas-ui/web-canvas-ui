import React, { useLayoutEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import {
    editNativeNumber,
    nativeNumberState,
    normalizeNativeNumber,
    stepNativeNumber,
    type NativeNumberState,
} from './number-input';
import type { NativeInputLayer, NativeNumberInputConfig } from './scene';

interface NumberInputOverlayProps {
    input: NativeInputLayer;
    number: NativeNumberInputConfig;
    tooltipHint?: string;
    onTooltipFocus?: (focused: boolean) => void;
    accessibility: boolean;
}

export function NumberInputOverlay({
    input,
    number,
    tooltipHint,
    onTooltipFocus,
    accessibility,
}: NumberInputOverlayProps): React.ReactElement {
    const [state, setState] = useState(() =>
        nativeNumberState(number.value === undefined ? number.defaultValue : number.value),
    );
    const stateRef = useRef(state);
    const [focused, setFocused] = useState(false);

    useLayoutEffect(() => {
        if (number.value !== undefined && !Object.is(number.value, stateRef.current.value)) {
            const next = nativeNumberState(number.value);
            stateRef.current = next;
            setState(next);
        }
    }, [number]);

    function apply(next: NativeNumberState): void {
        const changed = !Object.is(next.value, stateRef.current.value);
        stateRef.current = next;
        setState(next);
        if (changed) number.onChange?.(next.value);
    }

    function step(direction: 1 | -1): void {
        if (input.disabled || input.readOnly) return;
        apply(stepNativeNumber(stateRef.current, number.step, direction, number.min, number.max));
    }

    const blocked = input.disabled || input.readOnly;
    const increaseDisabled =
        blocked || (state.value !== null && number.max !== undefined && state.value >= number.max);
    const decreaseDisabled =
        blocked || (state.value !== null && number.min !== undefined && state.value <= number.min);

    return (
        <View
            accessibilityElementsHidden={!accessibility}
            importantForAccessibility={accessibility ? 'auto' : 'no-hide-descendants'}
            aria-hidden={!accessibility}
            style={{
                position: 'absolute',
                zIndex: 1,
                display: input.hidden ? 'none' : 'flex',
                left: input.x,
                top: input.y,
                width: input.width,
                height: input.height,
                flexDirection: 'row',
                borderWidth: 1,
                borderColor: focused ? input.focusBorderColor : input.borderColor,
                borderRadius: input.borderRadius,
                backgroundColor: input.backgroundColor,
                opacity: input.disabled ? 0.55 : 1,
                overflow: 'hidden',
            }}
        >
            <TextInput
                accessible={accessibility}
                aria-hidden={!accessibility}
                importantForAccessibility={accessibility ? 'auto' : 'no-hide-descendants'}
                tabIndex={accessibility ? 0 : -1}
                accessibilityRole="spinbutton"
                accessibilityLabel={number.ariaLabel}
                accessibilityHint={tooltipHint}
                accessibilityValue={{
                    min: number.min,
                    max: number.max,
                    now: state.value === null ? undefined : state.value,
                    text: state.draft,
                }}
                aria-valuemin={number.min}
                aria-valuemax={number.max}
                aria-valuenow={state.value === null ? undefined : state.value}
                aria-valuetext={state.draft}
                aria-disabled={input.disabled}
                // React Native Web treats even aria-readonly={false} as read-only.
                aria-readonly={input.readOnly || undefined}
                {...(Platform.OS === 'web' ? { disabled: input.disabled } : {})}
                value={state.draft}
                placeholder={input.placeholder}
                placeholderTextColor={input.placeholderColor}
                keyboardType="decimal-pad"
                editable={!blocked}
                readOnly={blocked}
                focusable={accessibility && !input.disabled}
                onChangeText={(draft) => apply(editNativeNumber(stateRef.current, draft))}
                onFocus={() => {
                    setFocused(true);
                    onTooltipFocus?.(true);
                    input.onFocus?.();
                }}
                onBlur={() => {
                    setFocused(false);
                    onTooltipFocus?.(false);
                    apply(normalizeNativeNumber(stateRef.current, number.min, number.max));
                    input.onBlur?.();
                }}
                onKeyPress={(event) => {
                    const key = event.nativeEvent.key;
                    if (key === 'ArrowUp' || key === 'ArrowDown') {
                        event.preventDefault();
                        step(key === 'ArrowUp' ? 1 : -1);
                    }
                }}
                style={{
                    flex: 1,
                    minWidth: 0,
                    height: '100%',
                    paddingHorizontal: input.padding,
                    paddingVertical: 0,
                    color: input.color,
                    fontSize: input.fontSize,
                    fontFamily: input.fontFamily,
                    textAlignVertical: 'center',
                    includeFontPadding: false,
                }}
            />
            <View style={{ width: 24, borderLeftWidth: 1, borderLeftColor: input.borderColor }}>
                {(
                    [
                        {
                            direction: 1,
                            disabled: increaseDisabled,
                            label: 'Increase',
                            symbol: '▲',
                        },
                        {
                            direction: -1,
                            disabled: decreaseDisabled,
                            label: 'Decrease',
                            symbol: '▼',
                        },
                    ] as const
                ).map(({ direction, disabled, label, symbol }, index) => (
                    <Pressable
                        key={direction}
                        accessibilityRole="button"
                        accessibilityLabel={`${label} ${number.ariaLabel}`}
                        accessibilityState={{ disabled }}
                        disabled={disabled}
                        onPress={() => step(direction)}
                        style={{
                            flex: 1,
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderTopWidth: index === 1 ? 1 : 0,
                            borderTopColor: input.borderColor,
                        }}
                    >
                        <Text
                            selectable={false}
                            style={{
                                color: disabled ? input.placeholderColor : input.color,
                                fontSize: 8,
                                includeFontPadding: false,
                            }}
                        >
                            {symbol}
                        </Text>
                    </Pressable>
                ))}
            </View>
        </View>
    );
}
