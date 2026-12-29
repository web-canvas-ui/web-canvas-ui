import React from 'react';
import { carouselIndex } from '../components/Carousel/logic';
import { ICON_NAMES } from '../components/Icon/icon';
import { tabIconLayout, tabIndicatorBounds } from '../components/Tabs/logic';
import { collapseHeaderLayout, toggleCollapseKeys } from '../components/Collapse/logic';
import {
    menuMetrics,
    menuSelectedKeys,
    toggleMenuKeys,
    validateMenuProps,
} from '../components/Menu/logic';
import {
    createTableChildren,
    tableCellHeight,
    validateTableProps,
} from '../components/Table/table';
import { validateScrollDuration, validateScrollTop } from '../components/Scrollbar';
import { number } from '../components/draw-utils';
import {
    GLASS_TABS_DEFAULT_FONT_SIZE,
    glassTabOptions,
    glassTabsSize,
} from '../glass-components/GlassTabs/glass-tabs';
import type { VNode } from '../types';
import type { NativeCanvasKind, NativeCanvasNode, NativeClip, NativeGlassTab } from './scene';
import { nativePalette } from './theme';
import { translateNativeTransform } from './transform';
import {
    nativeCarouselIndex,
    type NativeCarouselBinding,
    type NativeCarouselInfo,
    type NativeCarouselTransition,
} from './carousel';
import type { NativeCarouselTouchRegion } from './touch';
import { carouselItemOffset } from '../engine/vnodes';
import { nativeContentHeight } from './scroll-view';
import { createComponent } from './components/shared';

const MenuViewport = createComponent<Record<string, unknown>>('menu');
const TableViewport = createComponent<Record<string, unknown>>('table');

export interface CompositeState {
    selected?: string;
    dragPosition?: number;
    keys?: string[];
    index?: number;
}

export interface NativeAutoplay {
    key: string;
    interval: number;
    index: number;
    next: () => void;
}

function intersectNativeClip(first?: NativeClip, second?: NativeClip): NativeClip | undefined {
    if (!first) return second;
    if (!second) return first;
    const x = Math.max(first.x, second.x);
    const y = Math.max(first.y, second.y);
    return {
        x,
        y,
        width: Math.max(0, Math.min(first.x + first.width, second.x + second.width) - x),
        height: Math.max(0, Math.min(first.y + first.height, second.y + second.height) - y),
    };
}

function toNativeCellNode(node: VNode, key: string): NativeCanvasNode {
    return {
        type: node.type as NativeCanvasKind,
        key,
        props: node.props,
        children: node.children.map((child, index) =>
            toNativeCellNode(child, `${key}:${child.key ?? index}`),
        ),
    };
}

export function expandNativeComposites(
    roots: NativeCanvasNode[],
    states: ReadonlyMap<string, CompositeState>,
    update: (key: string, patch: CompositeState) => void,
    palette = nativePalette(),
    transitions: ReadonlyMap<string, NativeCarouselTransition> = new Map(),
    onCarouselRequest?: (key: string, from: number, to: number, direction: -1 | 1) => void,
    collectTouchRegions = false,
) {
    const nodes: NativeCanvasNode[] = [];
    const autoplay: NativeAutoplay[] = [];
    const carouselBindings: NativeCarouselBinding[] = [];
    const initialCarouselStates = new Map<string, number>();
    const carousels: NativeCarouselInfo[] = [];
    const touchCarousels: NativeCarouselTouchRegion[] = [];
    const present = new Set<string>();
    const accent = palette['--canvas-ui-tabs-active-color'];
    const foreground = palette['--canvas-ui-text-color'];
    const surface = palette['--canvas-ui-tabs-background'];

    function visit(
        node: NativeCanvasNode,
        dy = 0,
        parentHidden = false,
        dx = 0,
        clip?: NativeClip,
    ) {
        const p = node.props;
        const key = node.stateKey ?? node.key;
        const hidden = parentHidden || node.hidden === true || p.visible === false;
        const x = number(p.x, 0) + dx;
        const y = number(p.y, 0) + dy;
        const glassSize = node.type === 'glassTabs' ? glassTabsSize(p) : undefined;
        const width = glassSize?.width ?? number(p.width, 300);
        const height = glassSize?.height ?? number(p.height, node.type === 'carousel' ? 180 : 40);
        const header = number(p.headerHeight, 40);
        const state = states.get(key);
        const add = (
            type: NativeCanvasNode['type'],
            id: string,
            props: Record<string, unknown>,
            glassTab?: NativeGlassTab,
        ) => {
            nodes.push({
                type,
                key: `${key}:${id}`,
                hidden,
                clip,
                glassTab,
                tooltipKeys: node.tooltipKeys,
                popoverKeys: node.popoverKeys,
                ...(node.transform
                    ? {
                          transform:
                              dx || dy
                                  ? translateNativeTransform(node.transform, dx, dy)
                                  : node.transform,
                      }
                    : {}),
                props: {
                    _nativeEventTarget: p._nativeEventTarget,
                    _nativeEventOrigin: { x, y },
                    x,
                    y,
                    width,
                    height,
                    ...props,
                },
            });
        };
        const button = (
            id: string,
            text: string,
            onClick: () => void,
            props: Record<string, unknown>,
            glassTab?: NativeGlassTab,
        ) =>
            add(
                'button',
                id,
                {
                    text,
                    onClick,
                    fontSize: 14,
                    maxLines: 1,
                    borderRadius: 0,
                    backgroundColor: surface,
                    pressedBackgroundColor: palette['--canvas-ui-slider-track'],
                    fontColor: foreground,
                    ...props,
                },
                glassTab,
            );
        const scrollViewport = (
            id: string,
            top: number,
            viewportWidth: number,
            viewportHeight: number,
            contentHeight: number,
            scrollChildrenAt: (scrollTop: number) => React.ReactNode,
            thumbFallback?: string,
        ) => {
            nodes.push({
                type: 'scrollView',
                key: `${key}:${id}`,
                hidden,
                clip,
                tooltipKeys: node.tooltipKeys,
                popoverKeys: node.popoverKeys,
                props: {
                    x,
                    y: y + top,
                    width: viewportWidth,
                    height: viewportHeight,
                    contentHeight,
                    scrollTop: p.scrollTop,
                    scrollDuration: p.scrollDuration,
                    showScrollbar: p.showScrollbar,
                    scrollbarWidth: p.scrollbarWidth,
                    scrollbarThumbMinHeight: p.scrollbarThumbMinHeight,
                    scrollbarTrackColor: p.scrollbarTrackColor,
                    scrollbarThumbColor: p.scrollbarThumbColor ?? thumbFallback,
                    scrollbarRadius: p.scrollbarRadius,
                    scrollbarThumbInset: p.scrollbarThumbInset,
                },
                scrollChildrenAt,
            });
        };
        const content = (
            item: NativeCanvasNode,
            top: number,
            visible: boolean,
            left = 0,
            childClip = clip,
        ) => {
            for (const child of item.children ?? [])
                visit(child, dy + top, hidden || !visible, dx + left, childClip);
        };
        const itemType = node.type === 'tabs' ? 'tabItem' : `${node.type}Item`;
        const items = (node.children ?? []).filter(
            (item) => !item.hidden && item.type === itemType,
        );
        if (
            p._nativeEventTarget &&
            ['tabs', 'collapse', 'carousel', 'glassTabs', 'menu'].includes(node.type)
        )
            add('rect', 'event-target', {
                height: number(p.height, node.type === 'tabs' ? 200 : height),
                _nativeHitOnly: true,
            });
        switch (node.type) {
            case 'tabs':
            case 'glassTabs': {
                const glass = node.type === 'glassTabs';
                const entries = glass
                    ? glassTabOptions(p.options).map((option) => ({
                          id: option.value,
                          title: option.label,
                          disabled: option.disabled === true,
                          icon: option.icon,
                      }))
                    : items.map((item) => ({
                          id: String(item.props.id),
                          title: String(item.props.title),
                          disabled: item.props.disabled === true,
                          icon: item.props.icon,
                      }));
                if (!entries.length || (glass && (width <= 0 || height <= 0))) break;
                const controlled = glass ? p.value : p.activeKey;
                const requested =
                    controlled ?? state?.selected ?? (glass ? p.defaultValue : p.defaultActiveKey);
                const selected =
                    requested === undefined && !glass
                        ? entries[0]
                        : entries.find((entry) => entry.id === requested);
                const size = width / entries.length;
                if (glass) {
                    add('rect', 'track', {
                        radius: height / 2,
                        color: '#505a692e',
                        _glass: p.frosted === true,
                        frosted: p.frosted,
                    });
                    if (selected || state?.dragPosition !== undefined) {
                        const index =
                            state?.dragPosition ?? entries.findIndex((entry) => entry === selected);
                        add('rect', 'lens', {
                            x: x + index * size + 2,
                            y: y + 2,
                            width: size - 4,
                            height: height - 4,
                            radius: height / 2,
                            color: '#ffffff55',
                            _glass: true,
                            gradient: p.gradient,
                            _glassPosition: index,
                            _glassDragging: state?.dragPosition !== undefined,
                            _glassStep: size,
                        });
                    }
                }
                entries.forEach(({ id, title, disabled, icon: iconName }, index) => {
                    const active = selected?.id === id;
                    const left = x + index * size;
                    const isDisabled = disabled || (glass && p.disabled === true);
                    const color = isDisabled
                        ? palette['--canvas-ui-tabs-disabled-color']
                        : active
                          ? (p.activeColor ?? accent)
                          : glass
                            ? foreground
                            : (p.textColor ?? palette['--canvas-ui-tabs-color']);
                    const icon = tabIconLayout(
                        iconName,
                        size,
                        glass ? height : header,
                        glass ? number(p.fontSize, GLASS_TABS_DEFAULT_FONT_SIZE) : 14,
                        glass ? 'vertical' : 'horizontal',
                    );
                    button(
                        `tab:${id}`,
                        title,
                        () => {
                            if (active || isDisabled) return;
                            if (controlled === undefined) update(key, { selected: id });
                            if (typeof p.onChange === 'function') p.onChange(id);
                        },
                        {
                            disabled: isDisabled,
                            ...(glass
                                ? {
                                      fontSize: number(p.fontSize, GLASS_TABS_DEFAULT_FONT_SIZE),
                                      fontWeight: p.fontWeight,
                                      _textOffsetY: icon?.textOffsetY,
                                      ariaLabel:
                                          typeof p.ariaLabel === 'string' && p.ariaLabel.trim()
                                              ? `${p.ariaLabel}: ${title}`
                                              : title,
                                      _radio: true,
                                      _checked: active,
                                  }
                                : {}),
                            x: left,
                            width: size,
                            height: glass ? height : header,
                            _labelPadding: !glass && icon ? icon.size + 16 : undefined,
                            _labelRightPadding: !glass && icon ? 8 : undefined,
                            backgroundColor: glass ? 'transparent' : (p.backgroundColor ?? surface),
                            pressedBackgroundColor: glass
                                ? '#ffffff66'
                                : palette['--canvas-ui-slider-track'],
                            borderRadius: glass ? height / 2 : 0,
                            fontColor: color,
                        },
                        glass
                            ? { key, index, count: entries.length, x, y, width, height }
                            : undefined,
                    );
                    if (icon) {
                        add('icon', `icon:${id}`, {
                            name: icon.name,
                            size: icon.size,
                            x: left + (glass ? icon.x : 0),
                            y: y + icon.y,
                            color,
                            ...(!glass ? { _tabLabel: title, _tabWidth: size } : {}),
                        });
                    }
                    if (!glass) {
                        if (active) {
                            const indicator = tabIndicatorBounds(
                                left,
                                size,
                                typeof p.indicatorWidth === 'number' ? p.indicatorWidth : undefined,
                            );
                            add('rect', 'indicator', {
                                x: indicator.x,
                                y: y + header - 2,
                                width: indicator.width,
                                height: 2,
                                color: p.indicatorColor ?? palette['--canvas-ui-tabs-indicator'],
                            });
                        }
                        content(items[index], header, active);
                    }
                });
                break;
            }
            case 'collapse': {
                const requested = p.activeKeys ?? state?.keys ?? p.defaultActiveKeys ?? [];
                const selected = Array.isArray(requested)
                    ? requested.filter((key): key is string => typeof key === 'string')
                    : [];
                const keys = p.accordion ? selected.slice(0, 1) : selected;
                let top = 0;
                for (const item of items) {
                    const { id, title, disabled, backgroundColor, textColor, borderColor } =
                        item.props;
                    const value = String(id);
                    const expanded = keys.includes(value);
                    const border =
                        borderColor ?? p.borderColor ?? palette['--canvas-ui-collapse-border'];
                    const color = disabled
                        ? palette['--canvas-ui-collapse-disabled-color']
                        : (textColor ?? p.textColor ?? palette['--canvas-ui-collapse-color']);
                    const borderRadius = Math.max(0, number(p.borderRadius, 8));
                    const { showIndicator } = collapseHeaderLayout(width, header);
                    add('rect', `border:${value}`, {
                        y: y + top,
                        height: header,
                        color: border,
                        radius: borderRadius,
                    });
                    button(
                        `header:${value}`,
                        String(title ?? ''),
                        () => {
                            if (disabled) return;
                            const next = toggleCollapseKeys(keys, value, p.accordion === true);
                            if (p.activeKeys === undefined) update(key, { keys: next });
                            if (typeof p.onChange === 'function') p.onChange(next);
                        },
                        {
                            x: x + 1,
                            y: y + top + 1,
                            width: width - 2,
                            height: header - 2,
                            disabled,
                            ariaLabel: title,
                            textAlign: 'left',
                            _labelPadding: 15,
                            _labelRightPadding: showIndicator ? 35 : 8,
                            borderRadius: Math.max(0, borderRadius - 1),
                            backgroundColor:
                                backgroundColor ??
                                p.backgroundColor ??
                                palette['--canvas-ui-collapse-header-background'],
                            fontColor: color,
                        },
                    );
                    if (showIndicator)
                        add('text', `marker:${value}`, {
                            text: expanded ? '▾' : '▸',
                            x: x + width - 26,
                            y: y + top + header / 2 - 9,
                            width: 16,
                            height: 18,
                            fontSize: 14,
                            color,
                        });
                    top += header;
                    content(item, top, expanded);
                    if (expanded)
                        top += number(
                            item.props.height,
                            Math.max(
                                100,
                                nativeContentHeight(item.children ?? []) - number(item.props.y, 0),
                            ),
                        );
                }
                break;
            }
            case 'carousel': {
                const slides = (node.children ?? []).filter((item) => item.type === 'carouselItem');
                const count = slides.length;
                const loop = p.loop !== false;
                const index = nativeCarouselIndex(p, state?.index, count);
                const transition = transitions.get(key);
                const activeTransition = transition?.to === index ? transition : undefined;
                carousels.push({
                    key,
                    index,
                    count,
                    duration: Math.max(0, number(p.transitionDuration, 450)),
                    visible: !hidden,
                });
                if (p.activeIndex === undefined && state?.index === undefined)
                    initialCarouselStates.set(key, index);
                const change = (target: number) => {
                    if (activeTransition) return;
                    const next = carouselIndex(target, index, count, loop);
                    if (next === index) return;
                    onCarouselRequest?.(key, index, next, target > index ? 1 : -1);
                    if (p.activeIndex === undefined) update(key, { index: next });
                    if (typeof p.onChange === 'function') p.onChange(next);
                };
                if (collectTouchRegions && !hidden && p.disabled !== true && count > 1) {
                    touchCarousels.push({
                        key,
                        x,
                        y,
                        width,
                        height,
                        vertical: p.vertical === true,
                        transform:
                            node.transform && (dx || dy)
                                ? translateNativeTransform(node.transform, dx, dy)
                                : node.transform,
                        clip: intersectNativeClip(clip, node.clip),
                        step: (direction) => change(index + direction),
                    });
                }
                if (p.controller !== undefined) {
                    carouselBindings.push({
                        key,
                        controller: p.controller as NativeCarouselBinding['controller'],
                        index,
                        change,
                    });
                }
                if (p.backgroundColor) add('rect', 'background', { color: p.backgroundColor });
                const left = Math.max(x, clip?.x ?? x);
                const top = Math.max(y, clip?.y ?? y);
                const right = Math.min(x + width, clip ? clip.x + clip.width : x + width);
                const bottom = Math.min(y + height, clip ? clip.y + clip.height : y + height);
                const viewport = {
                    x: left,
                    y: top,
                    width: Math.max(0, right - left),
                    height: Math.max(0, bottom - top),
                };
                for (const child of node.children ?? []) {
                    if (child.type === 'carouselItem') {
                        const offset = carouselItemOffset(
                            slides.indexOf(child),
                            activeTransition,
                            activeTransition
                                ? activeTransition.progress *
                                      activeTransition.progress *
                                      (3 - 2 * activeTransition.progress)
                                : 1,
                            p.vertical === true ? height : width,
                        );
                        content(
                            child,
                            p.vertical === true ? offset : 0,
                            (activeTransition
                                ? slides.indexOf(child) === activeTransition.from ||
                                  slides.indexOf(child) === activeTransition.to
                                : slides.indexOf(child) === index) &&
                                !child.hidden &&
                                child.props.visible !== false,
                            p.vertical === true ? 0 : offset,
                            viewport,
                        );
                    } else visit(child, dy, hidden, dx, viewport);
                }
                if (count < 2) break;
                if (!hidden && p.autoplay !== false && (loop || index < count - 1)) {
                    autoplay.push({
                        key,
                        interval: Math.max(250, number(p.interval, 3000)),
                        index,
                        next: () => change(index + 1),
                    });
                }
                if (p.showArrows !== false) {
                    for (const step of [-1, 1]) {
                        const prev = step < 0;
                        const vertical = p.vertical === true;
                        button(
                            `arrow:${step}`,
                            vertical ? (prev ? '↑' : '↓') : prev ? '‹' : '›',
                            () => change(index + step),
                            {
                                x: vertical ? x + width / 2 - 16 : prev ? x + 6 : x + width - 38,
                                y: vertical
                                    ? prev
                                        ? y + 6
                                        : y + height - 38
                                    : y + height / 2 - 16,
                                width: 32,
                                height: 32,
                                ariaLabel: prev ? '上一张' : '下一张',
                                borderRadius: 16,
                                fontSize: 22,
                                disabled: !loop && (prev ? index === 0 : index === count - 1),
                                backgroundColor: '#0000004d',
                                fontColor: p.arrowColor ?? palette['--canvas-ui-carousel-arrow'],
                            },
                        );
                    }
                }
                if (p.showDots !== false)
                    slides.forEach((_, i) => {
                        const vertical = p.vertical === true;
                        const center = vertical
                            ? y + (height - (count - 1) * 14) / 2 + i * 14
                            : x + (width - (count - 1) * 14) / 2 + i * 14;
                        button(`dot:${i}`, '', () => change(i), {
                            x: vertical ? x + width - 24 : center - 7,
                            y: vertical ? center - 7 : y + height - 24,
                            width: 14,
                            height: vertical ? 14 : 24,
                            ariaLabel: `Slide ${i + 1}`,
                            backgroundColor: '#00000000',
                            pressedBackgroundColor: '#00000000',
                        });
                        add('rect', `mark:${i}`, {
                            x: vertical ? x + width - 18 : center - 4,
                            y: vertical ? center - 4 : y + height - 18,
                            width: 8,
                            height: 8,
                            radius: 4,
                            color:
                                i === index
                                    ? (p.activeDotColor ??
                                      palette['--canvas-ui-carousel-active-dot'])
                                    : (p.dotColor ?? '#ffffffa6'),
                        });
                    });
                break;
            }
            case 'menu': {
                validateMenuProps(p);
                validateScrollTop(p.scrollTop, 'Menu');
                validateScrollDuration(p.scrollDuration, 'Menu');
                const menu = p;
                const expanded = menu.expandedKeys ?? state?.keys ?? menu.defaultExpandedKeys ?? [];
                const selected = menu.selectedKey ?? state?.selected ?? menu.defaultSelectedKey;
                const selectedKeys = menuSelectedKeys(menu.items, selected);
                const metrics = menuMetrics({
                    ...menu,
                    expandedKeys: expanded,
                    _menuScrollTop: number(p._nativeMenuScrollTop, 0),
                });
                if (
                    p._nativeMenuViewport !== true &&
                    (metrics.maxScroll > 0 || p.scrollTop !== undefined)
                ) {
                    scrollViewport(
                        'menu-scroll',
                        0,
                        metrics.width,
                        metrics.height,
                        Math.max(metrics.height, metrics.contentHeight),
                        (scrollTop) =>
                            React.createElement(MenuViewport, {
                                ...p,
                                x: 0,
                                y: 0,
                                rotation: undefined,
                                scaleX: undefined,
                                scaleY: undefined,
                                scrollTop: undefined,
                                _nativeMenuViewport: true,
                                _nativeMenuScrollTop: scrollTop,
                                expandedKeys: expanded,
                                selectedKey: selected,
                                onExpandedChange: (keys: string[]) => {
                                    if (menu.expandedKeys === undefined) update(key, { keys });
                                    menu.onExpandedChange?.(keys);
                                },
                                onSelect: (
                                    selectedKey: string,
                                    item: (typeof menu.items)[number],
                                ) => {
                                    if (menu.selectedKey === undefined)
                                        update(key, { selected: selectedKey });
                                    menu.onSelect?.(selectedKey, item);
                                },
                            }),
                        menu.scrollbarColor ?? palette['--canvas-ui-menu-scrollbar'],
                    );
                    break;
                }
                const { itemHeight, indent } = metrics;
                add('rect', 'border', {
                    width: metrics.width,
                    height: metrics.height,
                    color: menu.borderColor ?? palette['--canvas-ui-menu-border'],
                });
                add('rect', 'background', {
                    x: x + 1,
                    y: y + 1,
                    width: metrics.width - 2,
                    height: metrics.height - 2,
                    color: menu.backgroundColor ?? palette['--canvas-ui-menu-background'],
                });
                metrics.rows.forEach(({ item, depth, hasChildren }, i) => {
                    const localY = i * itemHeight - metrics.scrollTop;
                    if (localY >= metrics.height || localY + itemHeight <= 0) return;
                    const disabled = menu.disabled || item.disabled;
                    const active = selectedKeys.has(item.key);
                    const color = disabled
                        ? (menu.disabledColor ?? palette['--canvas-ui-menu-disabled'])
                        : active
                          ? (menu.selectedColor ?? palette['--canvas-ui-menu-selected'])
                          : (menu.textColor ?? palette['--canvas-ui-menu-color']);
                    const rowY = y + localY;
                    const icon = ICON_NAMES.find((name) => name === item.icon);
                    button(
                        `row:${item.key}`,
                        item.label,
                        () => {
                            if (disabled) return;
                            if (hasChildren) {
                                const keys = toggleMenuKeys(expanded, item.key);
                                if (!menu.expandedKeys) update(key, { keys });
                                menu.onExpandedChange?.(keys);
                            } else {
                                if (menu.selectedKey === undefined)
                                    update(key, { selected: item.key });
                                menu.onSelect?.(item.key, item);
                            }
                        },
                        {
                            ariaLabel: item.label,
                            disabled,
                            x: x + 1,
                            y: rowY + 1,
                            textAlign: 'left',
                            _labelPadding: 11 + depth * indent + (icon ? 24 : 0),
                            _labelRightPadding: hasChildren ? 28 : 12,
                            _textOffsetY: icon ? 1 : undefined,
                            width: metrics.width - 2,
                            height: Math.min(itemHeight, metrics.height - localY) - 2,
                            fontSize: menu.fontSize ?? 14,
                            fontColor: color,
                            pressedBackgroundColor:
                                menu.hoverBackgroundColor ??
                                palette['--canvas-ui-menu-hover-background'],
                            backgroundColor:
                                active && !hasChildren
                                    ? (menu.selectedBackgroundColor ??
                                      palette['--canvas-ui-menu-selected-background'])
                                    : 'transparent',
                        },
                    );
                    if (icon)
                        add('icon', `icon:${item.key}`, {
                            name: icon,
                            size: 16,
                            x: x + 12 + depth * indent,
                            y: rowY + (itemHeight - 16) / 2,
                            color,
                        });
                    if (hasChildren)
                        add('text', `marker:${item.key}`, {
                            text: expanded.includes(item.key) ? '▾' : '▸',
                            x: x + metrics.width - 17,
                            y: rowY + itemHeight / 2 - 9,
                            width: 16,
                            height: 18,
                            fontSize: 14,
                            color,
                        });
                });
                break;
            }
            case 'table': {
                validateTableProps(p);
                validateScrollTop(p.scrollTop, 'Table');
                validateScrollDuration(p.scrollDuration, 'Table');
                const selected = p.selectedRowKeys ?? state?.keys ?? p.defaultSelectedRowKeys ?? [];
                const headerHeight = tableCellHeight(p.compact);
                const bodyHeight = p.height - headerHeight;
                const contentHeight = Math.max(bodyHeight, p.rows.length * headerHeight);
                const bodyOnly = p._nativeTableBodyOnly === true;
                const bodyOffset = bodyOnly ? number(p._nativeTableScrollTop, 0) : 0;
                const sections = createTableChildren(
                    { ...p, borderColor: p.borderColor ?? palette['--canvas-ui-table-border'] },
                    selected,
                    (keys) => {
                        if (p.selectedRowKeys === undefined) update(key, { keys });
                        p.onSelectionChange?.(keys);
                    },
                    bodyOffset,
                );
                const cell = (
                    child: VNode,
                    path: string,
                    top: number,
                    left = 0,
                    cellClip?: NativeClip,
                ) => {
                    if (child.props._tablePart === 'hover') return;
                    left += number(child.props.x, 0);
                    const row = top + number(child.props.y, 0);
                    if (row >= height || left >= width) return;
                    const id = `${path}:${child.key}`;
                    let nextClip = cellClip;
                    if (child.type === 'group' && child.props._tableCell === true) {
                        nextClip = intersectNativeClip(nextClip, {
                            x: x + left,
                            y: y + row,
                            width: number(child.props.width, width - left),
                            height: number(child.props.height, height - row),
                        });
                    }
                    if (child.type === 'scrollView' || child.type === 'group') {
                        for (const nested of child.children) cell(nested, id, row, left, nextClip);
                    } else {
                        const remaining = height - row;
                        if (
                            child.type === 'checkbox' &&
                            number(child.props.optionHeight, 0) > remaining
                        )
                            return;
                        const nativeNode = toNativeCellNode(
                            {
                                ...child,
                                props: {
                                    ...child.props,
                                    width: Math.min(width - left, number(child.props.width, width)),
                                    height: Math.min(remaining, number(child.props.height, 40)),
                                    ...(child.key === 'background'
                                        ? { color: palette['--canvas-ui-table-header-background'] }
                                        : {}),
                                },
                            },
                            id,
                        );
                        visit(
                            {
                                ...nativeNode,
                                props: { ...nativeNode.props, x: left, y: row },
                            },
                            y,
                            hidden,
                            x,
                            nextClip ?? clip,
                        );
                    }
                };
                if (bodyOnly) {
                    cell(
                        sections[1],
                        `${key}:table`,
                        -headerHeight - bodyOffset,
                        0,
                        intersectNativeClip(clip, { x, y, width, height: bodyHeight }),
                    );
                } else {
                    cell(sections[0], `${key}:table`, 0);
                    if (contentHeight > bodyHeight || p.scrollTop !== undefined) {
                        scrollViewport(
                            'table-scroll',
                            headerHeight,
                            width,
                            bodyHeight,
                            contentHeight,
                            (scrollTop) =>
                                React.createElement(TableViewport, {
                                    ...p,
                                    x: 0,
                                    y: 0,
                                    rotation: undefined,
                                    scaleX: undefined,
                                    scaleY: undefined,
                                    scrollTop: undefined,
                                    _nativeTableBodyOnly: true,
                                    _nativeTableScrollTop: scrollTop,
                                    selectedRowKeys: selected,
                                    onSelectionChange: (keys: string[]) => {
                                        if (p.selectedRowKeys === undefined) update(key, { keys });
                                        p.onSelectionChange?.(keys);
                                    },
                                }),
                        );
                    } else cell(sections[1], `${key}:table`, 0);
                }
                break;
            }
            default:
                nodes.push(
                    dx || dy || parentHidden || clip
                        ? {
                              ...node,
                              hidden,
                              clip,
                              props: { ...p, x, y },
                              ...(node.transform && (dx || dy)
                                  ? { transform: translateNativeTransform(node.transform, dx, dy) }
                                  : {}),
                          }
                        : node,
                );
                return;
        }
        present.add(key);
    }
    for (const root of roots) visit(root);
    return {
        nodes,
        autoplay,
        present,
        carouselBindings,
        initialCarouselStates,
        carousels,
        touchCarousels,
    };
}
