import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { dropdownMetrics } from '../components/Dropdown/logic';
import type { DropdownOption } from '../components/Dropdown/dropdown';
import type { NativeDropdownLayer } from './scene';

interface DropdownOverlayProps {
    dropdown: NativeDropdownLayer;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tooltipHint?: string;
    onTooltipFocus?: (focused: boolean) => void;
    accessibility: boolean;
}

export function DropdownOverlay({
    dropdown,
    open,
    onOpenChange,
    tooltipHint,
    onTooltipFocus,
    accessibility,
}: DropdownOverlayProps): React.ReactElement {
    const [uncontrolledValue, setUncontrolledValue] = useState(dropdown.defaultValue);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(-1);
    const listRef = useRef<ScrollView>(null);
    const value = dropdown.value ?? uncontrolledValue;
    const selected = dropdown.options.find((option) => option.value === value);
    const metrics = dropdownMetrics({
        height: dropdown.height,
        searchable: dropdown.searchable,
        options: dropdown.options,
        maxVisibleOptions: dropdown.maxVisibleOptions,
        _search: query,
    });

    useEffect(() => {
        if (!open) {
            setQuery('');
            setActive(-1);
        }
    }, [open]);

    function choose(option: DropdownOption): void {
        if (option.disabled || dropdown.disabled) return;
        if (dropdown.value === undefined) setUncontrolledValue(option.value);
        dropdown.onChange?.(option.value);
        onOpenChange(false);
    }

    function moveActive(direction: 1 | -1): void {
        let index = active < 0 && direction < 0 ? 0 : active;
        for (let count = 0; count < metrics.options.length; count += 1) {
            index = (index + direction + metrics.options.length) % metrics.options.length;
            if (!metrics.options[index].disabled) {
                setActive(index);
                listRef.current?.scrollTo({ y: index * metrics.rowHeight, animated: false });
                return;
            }
        }
    }

    return (
        <View
            accessibilityElementsHidden={!accessibility}
            importantForAccessibility={accessibility ? 'auto' : 'no-hide-descendants'}
            aria-hidden={!accessibility}
            style={{
                position: 'absolute',
                display: dropdown.hidden ? 'none' : 'flex',
                left: dropdown.x,
                top: dropdown.y,
                width: dropdown.width,
                height: dropdown.height + (open ? metrics.popupHeight + 2 : 0),
                zIndex: open ? 4 : 2,
            }}
        >
            <View
                style={{
                    height: dropdown.height,
                    flexDirection: 'row',
                    borderWidth: 1,
                    borderColor: open ? dropdown.focusBorderColor : dropdown.borderColor,
                    borderRadius: dropdown.borderRadius,
                    backgroundColor: dropdown.backgroundColor,
                    opacity: dropdown.disabled ? 0.55 : 1,
                }}
            >
                <Pressable
                    accessible={accessibility}
                    aria-hidden={!accessibility}
                    importantForAccessibility={accessibility ? 'auto' : 'no-hide-descendants'}
                    tabIndex={accessibility ? 0 : -1}
                    accessibilityRole="combobox"
                    accessibilityLabel={dropdown.ariaLabel}
                    accessibilityHint={tooltipHint}
                    onFocus={() => onTooltipFocus?.(true)}
                    onBlur={() => onTooltipFocus?.(false)}
                    accessibilityValue={{ text: selected?.label ?? dropdown.placeholder }}
                    accessibilityState={{ disabled: dropdown.disabled, expanded: open }}
                    aria-expanded={open}
                    aria-disabled={dropdown.disabled}
                    disabled={dropdown.disabled}
                    focusable={accessibility && !dropdown.disabled}
                    onPress={() => onOpenChange(!open)}
                    style={{
                        flex: 1,
                        minWidth: 0,
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 8,
                    }}
                >
                    <Text
                        numberOfLines={1}
                        style={{
                            flex: 1,
                            color: selected ? dropdown.color : dropdown.placeholderColor,
                            fontSize: dropdown.fontSize,
                        }}
                    >
                        {selected?.label ?? dropdown.placeholder}
                    </Text>
                    <Text style={{ color: dropdown.color }}>▾</Text>
                </Pressable>
                {dropdown.clearable && value && !dropdown.disabled ? (
                    <Pressable
                        accessible={accessibility}
                        aria-hidden={!accessibility}
                        importantForAccessibility={accessibility ? 'auto' : 'no-hide-descendants'}
                        tabIndex={accessibility ? 0 : -1}
                        accessibilityRole="button"
                        accessibilityLabel={`Clear ${dropdown.ariaLabel}`}
                        onPress={() => {
                            if (dropdown.value === undefined) setUncontrolledValue('');
                            dropdown.onChange?.('');
                            onOpenChange(false);
                        }}
                        style={{ width: 30, alignItems: 'center', justifyContent: 'center' }}
                    >
                        <Text style={{ color: dropdown.color }}>×</Text>
                    </Pressable>
                ) : null}
            </View>
            {open ? (
                <View
                    style={{
                        borderWidth: 1,
                        borderColor: dropdown.optionBorder,
                        backgroundColor: dropdown.optionBackground,
                    }}
                >
                    {dropdown.searchable ? (
                        <TextInput
                            accessible={accessibility}
                            aria-hidden={!accessibility}
                            importantForAccessibility={
                                accessibility ? 'auto' : 'no-hide-descendants'
                            }
                            tabIndex={accessibility ? 0 : -1}
                            accessibilityLabel={`Search ${dropdown.ariaLabel}`}
                            value={query}
                            onChangeText={(text) => {
                                setQuery(text);
                                setActive(-1);
                            }}
                            onKeyPress={(event) => {
                                const key = event.nativeEvent.key;
                                if (key === 'ArrowDown' || key === 'ArrowUp') {
                                    event.preventDefault();
                                    moveActive(key === 'ArrowDown' ? 1 : -1);
                                } else if (key === 'Enter' && metrics.options[active]) {
                                    event.preventDefault();
                                    choose(metrics.options[active]);
                                } else if (key === 'Escape') {
                                    onOpenChange(false);
                                }
                            }}
                            placeholder="Search..."
                            placeholderTextColor={dropdown.placeholderColor}
                            style={{
                                height: metrics.search,
                                paddingHorizontal: 8,
                                color: dropdown.color,
                                fontSize: dropdown.fontSize,
                                borderBottomWidth: 1,
                                borderBottomColor: dropdown.optionBorder,
                            }}
                        />
                    ) : null}
                    <ScrollView
                        ref={listRef}
                        nestedScrollEnabled
                        keyboardShouldPersistTaps="always"
                        style={{ height: metrics.listHeight }}
                    >
                        {metrics.options.length === 0 && dropdown.searchable ? (
                            <Text
                                style={{
                                    height: dropdown.height,
                                    paddingHorizontal: 8,
                                    color: dropdown.placeholderColor,
                                    textAlignVertical: 'center',
                                }}
                            >
                                No results
                            </Text>
                        ) : (
                            metrics.options.map((option, index) => (
                                <Pressable
                                    accessible={accessibility}
                                    aria-hidden={!accessibility}
                                    importantForAccessibility={
                                        accessibility ? 'auto' : 'no-hide-descendants'
                                    }
                                    tabIndex={accessibility ? 0 : -1}
                                    key={`${option.value}:${index}`}
                                    accessibilityRole="radio"
                                    accessibilityState={{
                                        checked: value === option.value,
                                        disabled: !!option.disabled,
                                    }}
                                    aria-checked={value === option.value}
                                    aria-disabled={!!option.disabled}
                                    disabled={option.disabled}
                                    onPress={() => choose(option)}
                                    style={{
                                        height: dropdown.height,
                                        paddingHorizontal: 8,
                                        justifyContent: 'center',
                                        backgroundColor:
                                            active === index || value === option.value
                                                ? '#1677ff1a'
                                                : 'transparent',
                                    }}
                                >
                                    <Text
                                        numberOfLines={1}
                                        style={{
                                            color: option.disabled
                                                ? dropdown.disabledColor
                                                : dropdown.color,
                                            fontSize: dropdown.fontSize,
                                        }}
                                    >
                                        {option.label}
                                    </Text>
                                </Pressable>
                            ))
                        )}
                    </ScrollView>
                </View>
            ) : null}
        </View>
    );
}
