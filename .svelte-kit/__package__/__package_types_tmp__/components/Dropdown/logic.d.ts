import type { DropdownOption } from './dropdown';
import type { SceneNode } from '../../scene';
export declare function normalizeDropdownOptions(value: unknown): DropdownOption[];
export declare function dropdownOptionAt(value: unknown, index: number): DropdownOption | undefined;
export declare function selectDropdownOption(node: SceneNode, option: DropdownOption): void;
export declare function clearDropdown(node: SceneNode): void;
export declare function dropdownMetrics(props: {
    height?: unknown;
    searchable?: unknown;
    options?: unknown;
    maxVisibleOptions?: unknown;
    _search?: unknown;
    _optionScroll?: unknown;
}): {
    rowHeight: number;
    search: number;
    options: DropdownOption[];
    listHeight: number;
    maxScroll: number;
    scroll: number;
    popupHeight: number;
};
