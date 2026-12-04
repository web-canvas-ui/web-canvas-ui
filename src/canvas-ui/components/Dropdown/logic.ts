import type { DropdownOption } from './dropdown';
import type { SceneNode } from '../../scene';
import { number } from '../draw-utils';

export function normalizeDropdownOptions(value: unknown): DropdownOption[] {
    if (!Array.isArray(value)) return [];
    return value.flatMap((option): DropdownOption[] => {
        if (typeof option === 'string') return [{ label: option, value: option }];
        if (!option || typeof option !== 'object') return [];
        const candidate = option as Partial<DropdownOption>;
        if (typeof candidate.label !== 'string' || typeof candidate.value !== 'string') return [];
        return [
            {
                label: candidate.label,
                value: candidate.value,
                disabled: candidate.disabled === true,
            },
        ];
    });
}

export function dropdownOptionAt(value: unknown, index: number): DropdownOption | undefined {
    return normalizeDropdownOptions(value)[index];
}

export function selectDropdownOption(node: SceneNode, option: DropdownOption): void {
    node.setProps({
        value: option.value,
        open: false,
        _search: '',
        _optionScroll: 0,
        _activeOption: -1,
        _hoverOption: -1,
    });
    const onChange = node.props.onChange;
    if (typeof onChange === 'function') onChange(option.value);
}

export function clearDropdown(node: SceneNode): void {
    if (node.props.disabled || node.props.value === '') return;
    node.setProps({
        value: '',
        open: false,
        _search: '',
        _optionScroll: 0,
        _activeOption: -1,
        _hoverOption: -1,
    });
    const onChange = node.props.onChange;
    if (typeof onChange === 'function') onChange('');
}

export function dropdownMetrics(props: {
    height?: unknown;
    searchable?: unknown;
    options?: unknown;
    maxVisibleOptions?: unknown;
    _search?: unknown;
    _optionScroll?: unknown;
}) {
    const rowHeight = Math.max(1, number(props.height, 36));
    const search = props.searchable === true ? rowHeight : 0;
    const query = typeof props._search === 'string' ? props._search.toLocaleLowerCase() : '';
    const options = normalizeDropdownOptions(props.options).filter((option) =>
        option.label.toLocaleLowerCase().includes(query),
    );
    const limit = props.maxVisibleOptions;
    if (limit !== undefined && (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1))
        throw new RangeError('Dropdown maxVisibleOptions must be a positive integer.');
    const rows = Math.min(options.length, typeof limit === 'number' ? limit : options.length);
    const listHeight = (rows || (props.searchable === true ? 1 : 0)) * rowHeight;
    const maxScroll = Math.max(0, options.length * rowHeight - listHeight);
    const scroll = Math.max(0, Math.min(maxScroll, number(props._optionScroll, 0)));
    return {
        rowHeight,
        search,
        options,
        listHeight,
        maxScroll,
        scroll,
        popupHeight: search + listHeight,
    };
}
