import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { calendarDays, calendarMonth, dateInBounds, moveCalendarMonth } from './date-picker';
import type { NativeDatePickerLayer } from './scene';

interface DatePickerOverlayProps {
    picker: NativeDatePickerLayer;
    open: boolean;
    canvasWidth: number;
    canvasHeight: number;
    onOpenChange: (open: boolean) => void;
    tooltipHint?: string;
    onTooltipFocus?: (focused: boolean) => void;
    accessibility: boolean;
}

export function DatePickerOverlay({
    picker,
    open,
    canvasWidth,
    canvasHeight,
    onOpenChange,
    tooltipHint,
    onTooltipFocus,
    accessibility,
}: DatePickerOverlayProps): React.ReactElement {
    const [uncontrolledValue, setUncontrolledValue] = useState(picker.defaultValue);
    const value = picker.value ?? uncontrolledValue;
    const [month, setMonth] = useState(() => calendarMonth(value));
    const popupWidth = Math.min(280, canvasWidth);
    const popupHeight = 296;
    const popupLeft = Math.max(0, Math.min(picker.x, canvasWidth - popupWidth)) - picker.x;
    const popupTop =
        picker.y + picker.height + popupHeight <= canvasHeight
            ? picker.height + 2
            : Math.max(-picker.y, -popupHeight - 2);

    function choose(next: string) {
        if (next && !dateInBounds(next, picker.minDate, picker.maxDate)) return;
        if (next !== value) {
            if (picker.value === undefined) setUncontrolledValue(next);
            picker.onChange?.(next);
        }
        onOpenChange(false);
    }

    function monthButton(direction: -1 | 1) {
        const next = moveCalendarMonth(month, direction);
        return (
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={direction < 0 ? 'Previous month' : 'Next month'}
                disabled={next === month}
                onPress={() => setMonth(next)}
                style={{
                    width: 36,
                    height: 36,
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <Text style={{ color: picker.color }}>{direction < 0 ? '‹' : '›'}</Text>
            </Pressable>
        );
    }

    return (
        <View
            accessibilityElementsHidden={!accessibility}
            importantForAccessibility={accessibility ? 'auto' : 'no-hide-descendants'}
            aria-hidden={!accessibility}
            style={{
                position: 'absolute',
                display: picker.hidden ? 'none' : 'flex',
                left: picker.x,
                top: picker.y,
                width: picker.width,
                height: picker.height,
                zIndex: open ? 4 : 2,
            }}
        >
            <Pressable
                accessible={accessibility}
                aria-hidden={!accessibility}
                importantForAccessibility={accessibility ? 'auto' : 'no-hide-descendants'}
                tabIndex={accessibility ? 0 : -1}
                accessibilityRole="button"
                accessibilityLabel={picker.ariaLabel}
                accessibilityHint={tooltipHint}
                onFocus={() => onTooltipFocus?.(true)}
                onBlur={() => onTooltipFocus?.(false)}
                accessibilityValue={{ text: value || picker.placeholder }}
                accessibilityState={{ disabled: picker.disabled, expanded: open }}
                disabled={picker.disabled}
                focusable={accessibility && !picker.disabled}
                onPress={() => {
                    if (!open) setMonth(calendarMonth(value));
                    onOpenChange(!open);
                }}
                style={{
                    height: picker.height,
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 8,
                    borderWidth: 1,
                    borderColor: open ? picker.focusBorderColor : picker.borderColor,
                    borderRadius: picker.borderRadius,
                    backgroundColor: picker.backgroundColor,
                    opacity: picker.disabled ? 0.55 : 1,
                }}
            >
                <Text
                    numberOfLines={1}
                    style={{
                        flex: 1,
                        fontSize: picker.fontSize,
                        color: value ? picker.color : picker.placeholderColor,
                    }}
                >
                    {value || picker.placeholder}
                </Text>
                <Text style={{ color: picker.color }}>▦</Text>
            </Pressable>
            {open ? (
                <View
                    style={{
                        position: 'absolute',
                        left: popupLeft,
                        top: popupTop,
                        width: popupWidth,
                        height: popupHeight,
                        padding: 8,
                        borderWidth: 1,
                        borderColor: picker.borderColor,
                        borderRadius: picker.borderRadius,
                        backgroundColor: picker.backgroundColor,
                    }}
                >
                    <View style={{ height: 36, flexDirection: 'row', alignItems: 'center' }}>
                        {monthButton(-1)}
                        <Text style={{ flex: 1, textAlign: 'center', color: picker.color }}>
                            {`${String(month.year).padStart(4, '0')}-${String(month.month).padStart(2, '0')}`}
                        </Text>
                        {monthButton(1)}
                    </View>
                    <View style={{ flexDirection: 'row', height: 24 }}>
                        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                            <Text
                                key={day}
                                style={{ flex: 1, textAlign: 'center', color: picker.color }}
                            >
                                {day}
                            </Text>
                        ))}
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        {calendarDays(month).map((date, index) => {
                            if (!date) {
                                return (
                                    <View
                                        key={`empty-${index}`}
                                        style={{ width: `${100 / 7}%`, height: 32 }}
                                    />
                                );
                            }
                            const disabled = !dateInBounds(date, picker.minDate, picker.maxDate);
                            return (
                                <Pressable
                                    key={date}
                                    accessibilityRole="button"
                                    accessibilityLabel={date}
                                    accessibilityState={{ disabled, selected: date === value }}
                                    disabled={disabled}
                                    onPress={() => choose(date)}
                                    style={{
                                        width: `${100 / 7}%`,
                                        height: 32,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        backgroundColor:
                                            date === value
                                                ? picker.focusBorderColor
                                                : 'transparent',
                                        borderRadius: 4,
                                    }}
                                >
                                    <Text
                                        style={{
                                            color:
                                                date === value
                                                    ? '#ffffff'
                                                    : disabled
                                                      ? picker.placeholderColor
                                                      : picker.color,
                                        }}
                                    >
                                        {String(Number(date.slice(8)))}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Clear date"
                        disabled={!value}
                        onPress={() => choose('')}
                        style={{ height: 24, alignItems: 'center', justifyContent: 'center' }}
                    >
                        <Text
                            style={{
                                color: value ? picker.focusBorderColor : picker.placeholderColor,
                            }}
                        >
                            Clear
                        </Text>
                    </Pressable>
                </View>
            ) : null}
        </View>
    );
}
