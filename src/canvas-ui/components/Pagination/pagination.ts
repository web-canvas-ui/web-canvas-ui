import type { TransformProps, VNode } from '../../types';
import type { ButtonProps } from '../Button';
import type { DropdownProps } from '../Dropdown';
import type { TextProps } from '../Text';
import { createComponent } from '../shared';
import { number } from '../draw-utils';

export interface PaginationProps extends TransformProps {
    total: number;
    current?: number;
    defaultCurrent?: number;
    pageSize?: number;
    defaultPageSize?: number;
    pageSizeOptions?: number[];
    disabled?: boolean;
    onChange?: (page: number, pageSize: number) => void;
    onPageSizeChange?: (pageSize: number) => void;
}

export const Pagination = createComponent<PaginationProps>('pagination');

const DEFAULT_PAGE_SIZES = [10, 20, 50];
const HEIGHT = 36;
const GAP = 6;

export function paginationWidth(children: VNode[]): number {
    return children.reduce(
        (width, child) => Math.max(width, number(child.props.x, 0) + number(child.props.width, 0)),
        0,
    );
}

function assertInteger(value: unknown, name: string, minimum: number): asserts value is number {
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < minimum) {
        throw new RangeError(`Pagination ${name} must be a safe integer of at least ${minimum}.`);
    }
}

/** Validates the public props before an engine reads them. */
export function validatePaginationProps(
    props: Record<string, unknown>,
): asserts props is Record<string, unknown> & PaginationProps {
    assertInteger(props.total, 'total', 0);
    for (const name of ['current', 'defaultCurrent', 'pageSize', 'defaultPageSize'] as const) {
        if (props[name] !== undefined) assertInteger(props[name], name, 1);
    }
    if (props.pageSizeOptions !== undefined) {
        if (!Array.isArray(props.pageSizeOptions)) {
            throw new TypeError('Pagination pageSizeOptions must be an array.');
        }
        for (const option of props.pageSizeOptions) {
            assertInteger(option, 'pageSizeOptions entry', 1);
        }
    }
    if (props.disabled !== undefined && typeof props.disabled !== 'boolean') {
        throw new TypeError('Pagination disabled must be a boolean.');
    }
    for (const name of ['onChange', 'onPageSizeChange'] as const) {
        if (props[name] !== undefined && typeof props[name] !== 'function') {
            throw new TypeError(`Pagination ${name} must be a function.`);
        }
    }
}

/** Returns at least one page, including for an empty result set. */
export function pageCount(total: number, pageSize: number): number {
    assertInteger(total, 'total', 0);
    assertInteger(pageSize, 'pageSize', 1);
    const remainder = total % pageSize;
    return Math.max(1, (total - remainder) / pageSize + (remainder > 0 ? 1 : 0));
}

/**
 * Builds positioned child controls from the parent's resolved state. The parent owns state,
 * onChange notifications, and resetting the page to 1 after a page-size change.
 * Invalid numeric inputs throw; a positive current page above the last page is clamped.
 */
export function createPaginationChildren(
    props: PaginationProps,
    current: number,
    pageSize: number,
    onPageChange: (page: number) => void,
    onPageSizeChange: (size: number) => void,
): VNode[] {
    validatePaginationProps({ ...props });
    const totalPages = pageCount(props.total, pageSize);
    assertInteger(current, 'current', 1);
    const options = props.pageSizeOptions ?? DEFAULT_PAGE_SIZES;
    const sizes = [...new Set([...options, pageSize])].sort((a, b) => a - b);
    const page = Math.min(current, totalPages);
    const disabled = props.disabled === true;
    const result: VNode[] = [];
    let x = 0;

    function button(key: string, buttonProps: ButtonProps, selected = false): void {
        result.push({
            type: 'button',
            key,
            props: {
                ...buttonProps,
                x,
                y: 0,
                borderRadius: 8,
                fontSize: buttonProps.fontSize ?? 14,
                _paginationButton: true,
                _paginationSelected: selected,
                _paginationCurrent: selected && !disabled && props.total > 0,
            },
            children: [],
        });
        x += (buttonProps.width ?? 36) + GAP;
    }

    const pageButtonWidth = Math.max(36, String(totalPages).length * 9 + 24);
    button('previous', {
        text: '‹',
        ariaLabel: 'Previous page',
        width: 36,
        height: HEIGHT,
        fontSize: 22,
        disabled: disabled || page === 1,
        onClick: () => {
            if (!disabled && page > 1) onPageChange(page - 1);
        },
    });

    const pages = [...new Set([1, page - 1, page, page + 1, totalPages])]
        .filter((value) => value >= 1 && value <= totalPages)
        .sort((a, b) => a - b);
    function pageButton(value: number): void {
        const selected = value === page;
        button(
            `page-${value}`,
            {
                text: String(value),
                ariaLabel: selected ? `Current page, page ${value}` : `Page ${value}`,
                width: pageButtonWidth,
                height: HEIGHT,
                disabled: disabled || selected || props.total === 0,
                onClick: () => {
                    if (!disabled && !selected && props.total > 0) onPageChange(value);
                },
            },
            selected,
        );
    }
    pages.forEach((value, index) => {
        const previous = pages[index - 1];
        if (previous !== undefined && value - previous === 2) {
            pageButton(previous + 1);
        } else if (previous !== undefined && value - previous > 2) {
            const textProps: TextProps = { text: '…', x, y: 8, width: 20, textAlign: 'center' };
            result.push({
                type: 'text',
                key: `ellipsis-${previous}`,
                props: { ...textProps },
                children: [],
            });
            x += 20 + GAP;
        }
        pageButton(value);
    });

    button('next', {
        text: '›',
        ariaLabel: 'Next page',
        width: 36,
        height: HEIGHT,
        fontSize: 22,
        borderRadius: 8,
        disabled: disabled || page === totalPages,
        onClick: () => {
            if (!disabled && page < totalPages) onPageChange(page + 1);
        },
    });

    const dropdownProps: DropdownProps = {
        x,
        y: 0,
        width: Math.max(120, String(sizes[sizes.length - 1]).length * 9 + 75),
        height: HEIGHT,
        ariaLabel: 'Items per page',
        value: String(pageSize),
        options: sizes.map((size) => ({ value: String(size), label: `${size} / page` })),
        disabled,
        onChange: (value) => {
            const size = sizes.find((option) => String(option) === value);
            if (!disabled && size !== undefined && size !== pageSize) onPageSizeChange(size);
        },
    };
    result.push({ type: 'dropdown', key: 'page-size', props: { ...dropdownProps }, children: [] });
    return result;
}
