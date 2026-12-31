import { descriptorKey } from '../scene';
import type { SceneNode } from '../scene';
import { IDENTITY_TRANSFORM, type TextControlProps, type Transform, type VNode } from '../types';
import { canvasFont, measureLines, measureTextWidth, number } from '../components/draw-utils';
import { validateStackProps } from './stack';
import { measureTextBox } from '../components/Text';
import { validateAlert } from '../components/Alert/alert';
import { textInputHeight } from '../components/Input';
import { isCheckboxKind, isInputKind, isRadioKind } from '../components/shared';
import { NUMBER_BUTTON_WIDTH, validateInputNumber } from '../components/InputNumber';
import { validateScrollDuration, validateScrollTop } from '../components/Scrollbar';
import type { TextBox, TextDrawProps } from '../components/Text';
import { multiplyTransform } from './transform';
import { setTreeVisibility } from './nodes';
import {
    carouselItemOffset,
    createVirtualGridLayout,
    DEFAULT_GRID_CELL_HEIGHT,
    layoutGridChildren,
    setVNodeVisibility,
    translateChildren,
    visibleGridChildren,
} from './vnodes';
import { transitionProgress } from './carousel';
import type { EngineCore, EngineState, TextControlDescription } from './state';
import { prepareForm } from './forms';
import {
    mergeCharacterWeapons,
    resolveCharacterWeaponChildren,
    validateCharacter,
} from '../components/Character';
import { createTableChildren, tableCellHeight, validateTableProps } from '../components/Table';
import {
    createPaginationChildren,
    pageCount,
    paginationWidth,
    validatePaginationProps,
} from '../components/Pagination';
import { menuMetrics, validateMenuProps } from '../components/Menu/logic';
import type { MenuDrawProps } from '../components/Menu';
import { skipNullishNode } from './nullish-props';
import {
    createCounterChildren,
    normalizedCounterValue,
    stepNumber,
    validateCounterProps,
} from '../components/Counter';

/**
 * The declarative-tree normalization pass. {@link prepare} walks the incoming VNode
 * tree once per update, resolving controlled/uncontrolled component state (tabs,
 * carousel, collapse, grid scroll, dialog centering, text-control overlays) into
 * engine-internal props before the scene graph is diffed.
 */

/** Body height used when a collapse item declares nothing and its children need even less. */
const COLLAPSE_MIN_BODY_HEIGHT = 100;

/**
 * Box a Text node needs once its content is wrapped and clamped. Shares {@link measureTextBox} with
 * the renderer, so a measured box can never disagree with the painted glyphs.
 */
function measureTextNode(props: Record<string, unknown>): TextBox {
    return measureTextBox(props as unknown as TextDrawProps);
}

/**
 * Body height of an expanded collapse item. An explicit `height` always wins; otherwise the direct
 * children decide the space, floored at the historical 100px default so existing trees keep their
 * spacing while a wrapped (or clamped) Text pushes the next header down instead of being drawn over
 * it. Measured on the raw vnodes, before the header offset is added to their `y`.
 */
function resolveCollapseBody(item: VNode): number {
    const declared = number(item.props.height, 0);
    if (declared > 0) return declared;
    let bottom = COLLAPSE_MIN_BODY_HEIGHT;
    for (const child of item.children) {
        const height =
            child.type === 'text'
                ? measureTextNode(child.props).height
                : isInputKind(child.type) ||
                    child.type === 'inputNumber' ||
                    child.type === 'textarea'
                  ? textInputHeight(child.props, child.type === 'textarea')
                  : number(child.props.height, 0);
        bottom = Math.max(bottom, number(child.props.y, 0) + height);
    }
    return bottom;
}

function keyForState(props: Record<string, unknown>, key: string): string {
    const value = props[key];
    if (Array.isArray(value)) return value.join(',');
    return typeof value === 'string' ? value : '';
}

function requestedScrollTop(
    state: EngineState,
    key: string,
    component: string,
    value: unknown,
    duration: unknown,
    current: number,
): number {
    validateScrollTop(value, component);
    validateScrollDuration(duration, component);
    state.activeRequestedScrollKeys.add(key);
    if (value === undefined) {
        state.requestedScrollPositions.delete(key);
        state.scrollAnimations.delete(key);
        return current;
    }
    if (state.requestedScrollPositions.get(key) === value) return current;
    state.requestedScrollPositions.set(key, value);
    state.scrollAnimations.delete(key);
    if (duration && value !== current) {
        state.scrollAnimations.set(key, { from: current, to: value, duration, elapsed: 0 });
        return current;
    }
    return value;
}

function activeTabKey(
    state: EngineState,
    stateKey: string,
    props: Record<string, unknown>,
    items: VNode[],
): string {
    const controlled = props.activeKey;
    if (typeof controlled === 'string') return controlled;
    const current = state.tabSelections.get(stateKey);
    const fallback =
        typeof props.defaultActiveKey === 'string'
            ? props.defaultActiveKey
            : String(items[0]?.props.id ?? '');
    const selected = current ?? fallback;
    state.tabSelections.set(stateKey, selected);
    return selected;
}

export function activeCollapseKeys(
    state: EngineState,
    stateKey: string,
    props: Record<string, unknown>,
): Set<string> {
    if (Array.isArray(props.activeKeys)) {
        const keys = props.activeKeys.filter((key): key is string => typeof key === 'string');
        return new Set(props.accordion ? keys.slice(0, 1) : keys);
    }
    const current = state.collapseSelections.get(stateKey);
    const initialKeys = Array.isArray(props.defaultActiveKeys)
        ? props.defaultActiveKeys.filter((key): key is string => typeof key === 'string')
        : [];
    const initial = props.accordion ? initialKeys.slice(0, 1) : initialKeys;
    const active = current ?? new Set(initial);
    state.collapseSelections.set(stateKey, active);
    return active;
}

export function layoutCollapseNodes(parent: SceneNode, active: Set<string>): void {
    const headerHeight = number(parent.props.headerHeight, 40);
    const width = number(parent.props.width, 300);
    let top = 0;
    for (const item of parent.children) {
        if (item.type !== 'collapseItem') continue;
        const expanded = active.has(String(item.props.id ?? ''));
        item.setProps({
            y: top + number(item.props._userY, 0),
            _expanded: expanded,
            _collapseWidth: width,
            _collapseHeaderHeight: headerHeight,
        });
        item.children.forEach((child) => setTreeVisibility(child, expanded));
        top += headerHeight + (expanded ? collapseBodyHeight(item) : 0);
    }
}

/**
 * Reads back the body height {@link prepare} resolved onto `_collapseBodyHeight`. Running the
 * measurement here a second time would be wrong: by now the children's `y` already carries the
 * header offset. The fallbacks keep hand-built scene nodes (and older trees) laying out as before.
 */
function collapseBodyHeight(item: SceneNode): number {
    return number(
        item.props._collapseBodyHeight,
        number(item.props.height, COLLAPSE_MIN_BODY_HEIGHT),
    );
}

export function prepare(
    core: EngineCore,
    state: EngineState,
    vnodes: VNode[],
    parentTransform: Transform,
    parentVisible: boolean,
    parentPath: string,
    descriptions: TextControlDescription[],
    parentType?: VNode['type'],
): VNode[] {
    return vnodes.map((inputNode, index) => {
        const vnode = skipNullishNode(inputNode, parentType);
        const path = descriptorKey(vnode, index, parentPath);
        const props = vnode.props;
        if (vnode.type === 'weapon' && parentType !== 'character') {
            throw new Error('<Weapon> must be used inside <Character>.');
        }
        const characterWeapons =
            vnode.type === 'character' ? resolveCharacterWeaponChildren(vnode.children) : undefined;
        const mergedCharacterWeapons = mergeCharacterWeapons(props.weapons, characterWeapons);
        if (isRadioKind(vnode.type) || isCheckboxKind(vnode.type)) {
            for (const key of ['width', 'height', 'size'] as const) {
                if (props[key] !== undefined)
                    throw new TypeError(
                        `${vnode.type} does not support ${key}; use scaleX/scaleY.`,
                    );
            }
        }
        if (vnode.type === 'alert') validateAlert(props);
        if (vnode.type === 'character') {
            validateCharacter(
                mergedCharacterWeapons === props.weapons
                    ? props
                    : { ...props, weapons: mergedCharacterWeapons },
            );
        }
        if (vnode.type === 'formItem' && props._formItemManaged !== true) {
            throw new Error('<FormItem> must be used inside <Form>.');
        }
        if (vnode.type === 'popoverContent' && props._popupContentManaged !== true)
            throw new Error('<PopoverContent> must be used inside <Popover>.');
        const transform = multiplyTransform(
            vnode.type === 'dialog' ? IDENTITY_TRANSFORM : parentTransform,
            props,
        );
        const visible =
            parentVisible &&
            props.visible !== false &&
            (vnode.type !== 'dialog' || props.open === true);
        const nextProps = { ...props };
        if (vnode.type === 'character' && mergedCharacterWeapons !== props.weapons) {
            nextProps.weapons = mergedCharacterWeapons;
        }
        if (vnode.type === 'stack' || vnode.type === 'flex') {
            validateStackProps(props, vnode.type);
            if (vnode.type === 'flex') {
                state.activeFlexKeys.add(path);
            } else state.activeStackKeys.add(path);
        }
        if (vnode.type === 'alert') {
            nextProps._alertStateKey = path;
            nextProps._alertClosed = state.closedAlerts.has(path);
            if (nextProps._alertClosed) nextProps.visible = false;
        }
        nextProps._userVisible =
            (typeof props._userVisible === 'boolean'
                ? props._userVisible
                : props.visible !== false) && nextProps._alertClosed !== true;

        if (vnode.type === 'text') {
            // Wrapping decides how wide and tall this node is, so containers and hit-testing get the
            // measured box instead of assuming a single fixed line.
            const box = measureTextNode(nextProps);
            nextProps._textWidth = box.width;
            nextProps._textHeight = box.height;
        }

        if (vnode.type === 'inputNumber') validateInputNumber(props);
        if (
            isInputKind(vnode.type) ||
            vnode.type === 'inputNumber' ||
            vnode.type === 'datePicker' ||
            vnode.type === 'textarea'
        ) {
            const id = `${vnode.type}:${path}`;
            nextProps._canvasInputId = id;
            nextProps._controlledValue = props.value !== undefined;
            descriptions.push({
                id,
                props:
                    vnode.type === 'inputNumber'
                        ? ({
                              ...props,
                              value: undefined,
                              defaultValue: undefined,
                              onChange: undefined,
                          } as TextControlProps)
                        : (props as unknown as TextControlProps),
                layout: {
                    width:
                        number(props.width, 200) -
                        (vnode.type === 'inputNumber' ? NUMBER_BUTTON_WIDTH : 0),
                    height:
                        vnode.type === 'datePicker'
                            ? number(props.height, 36)
                            : textInputHeight(props, vnode.type === 'textarea'),
                    transform,
                    visible,
                },
            });
        }

        let children = vnode.children;
        if (vnode.type === 'character') children = [];
        if (vnode.type === 'table') {
            validateTableProps(props);
            state.activeTableKeys.add(path);
            const selected =
                props.selectedRowKeys ??
                state.tableSelections.get(path) ??
                props.defaultSelectedRowKeys ??
                [];
            state.tableSelections.set(path, [...selected]);
            const bodyPath = `${path}/kbody`;
            const cellHeight = tableCellHeight(props.compact);
            const bodyHeight = props.height - cellHeight;
            const maxScroll = Math.max(0, props.rows.length * cellHeight - bodyHeight);
            const requested = requestedScrollTop(
                state,
                `table:${path}`,
                'Table',
                props.scrollTop,
                props.scrollDuration,
                state.scrollViewPositions.get(bodyPath) ?? 0,
            );
            const scrollTop = Math.max(0, Math.min(maxScroll, requested));
            state.scrollViewPositions.set(bodyPath, scrollTop);
            const selectionChange = (next: string[]) => {
                if (props.selectedRowKeys === undefined) {
                    state.tableSelections.set(path, [...next]);
                    if (core.refreshTableSelection) {
                        const keys = new Set(next);
                        core.refreshTableSelection(
                            path,
                            next,
                            props.rows.length > 0 && props.rows.every((row) => keys.has(row.key)),
                        );
                    } else core.refreshVirtualGrids();
                }
                props.onSelectionChange?.(next);
            };
            const getSelectedKeys = () =>
                props.selectedRowKeys ?? state.tableSelections.get(path) ?? [];
            const build = (position: number) =>
                createTableChildren(
                    props,
                    getSelectedKeys(),
                    selectionChange,
                    position,
                    getSelectedKeys,
                );
            state.tableWindows.set(path, (position) => build(position)[1].children);
            nextProps._tableStateKey = path;
            children = build(scrollTop);
        }
        if (vnode.type === 'pagination') {
            validatePaginationProps(props);
            state.activePaginationKeys.add(path);
            const refresh = () => {
                if (core.refreshPagination) core.refreshPagination(path);
                else core.refreshVirtualGrids();
            };
            const build = () => {
                const previous = state.paginationStates.get(path);
                const pageSize =
                    props.pageSize ?? previous?.pageSize ?? props.defaultPageSize ?? 10;
                const current = Math.min(
                    pageCount(props.total, pageSize),
                    props.current ?? previous?.current ?? props.defaultCurrent ?? 1,
                );
                state.paginationStates.set(path, { current, pageSize });
                return createPaginationChildren(
                    props,
                    current,
                    pageSize,
                    (next) => {
                        if (next === current) return;
                        if (props.current === undefined) {
                            state.paginationStates.set(path, { current: next, pageSize });
                            refresh();
                        }
                        props.onChange?.(next, pageSize);
                    },
                    (nextSize) => {
                        if (nextSize === pageSize) return;
                        if (props.current === undefined || props.pageSize === undefined) {
                            state.paginationStates.set(path, {
                                current: props.current === undefined ? 1 : current,
                                pageSize: props.pageSize === undefined ? nextSize : pageSize,
                            });
                        }
                        refresh();
                        props.onPageSizeChange?.(nextSize);
                        props.onChange?.(1, nextSize);
                    },
                );
            };
            state.paginationWindows.set(path, build);
            nextProps._paginationStateKey = path;
            children = build();
            nextProps._paginationWidth = paginationWidth(children);
        }
        if (vnode.type === 'counter') {
            validateCounterProps(props);
            state.activeCounterKeys.add(path);
            const previous = state.counterValues.get(path);
            const current = normalizedCounterValue(
                props.value ?? previous ?? props.defaultValue ?? 0,
                props,
            );
            if (props.value === undefined) state.counterValues.set(path, current);
            const step = props.step ?? 1;
            const build = () =>
                createCounterChildren(props, current, (direction) => {
                    if (props.disabled === true) return;
                    const next = normalizedCounterValue(
                        stepNumber(current, step, direction, props.min, props.max),
                        props,
                    );
                    if (next === current) return;
                    if (props.value === undefined) {
                        state.counterValues.set(path, next);
                        core.refreshVirtualGrids();
                    }
                    props.onChange?.(next);
                });
            nextProps._counterStateKey = path;
            children = build();
        }
        if (vnode.type === 'tooltip' || vnode.type === 'popover') {
            const tooltip = vnode.type === 'tooltip';
            const validChildren = tooltip
                ? children.length === 1 && children[0].type !== 'popoverContent'
                : children.length === 2 &&
                  children[0].type !== 'popoverContent' &&
                  children[1].type === 'popoverContent';
            if (!validChildren) {
                throw new Error(
                    tooltip
                        ? '<Tooltip> requires exactly one trigger child.'
                        : '<Popover> requires one trigger child followed by <PopoverContent>.',
                );
            }
            if (tooltip && typeof props.text !== 'string')
                throw new TypeError('Tooltip text must be a string.');
            for (const key of ['open', 'defaultOpen'] as const) {
                if (props[key] !== undefined && typeof props[key] !== 'boolean')
                    throw new TypeError(`${vnode.type} ${key} must be a boolean.`);
            }
            if (
                props.trigger !== undefined &&
                props.trigger !== 'click' &&
                props.trigger !== 'hover'
            )
                throw new TypeError(
                    `${tooltip ? 'Tooltip' : 'Popover'} trigger must be 'click' or 'hover'.`,
                );
            if (
                props.placement !== undefined &&
                !['top', 'bottom', 'left', 'right'].includes(String(props.placement))
            )
                throw new TypeError('Popup placement must be top, bottom, left, or right.');
            const controlled = typeof props.open === 'boolean';
            const open = controlled
                ? props.open === true
                : (state.popupOpen.get(path) ?? props.defaultOpen === true);
            state.activePopupKeys.add(path);
            if (!controlled) state.popupOpen.set(path, open);
            nextProps._popupStateKey = path;
            nextProps._popupOpen = open;
            nextProps._popupControlled = controlled;
            const text = tooltip ? String(props.text) : '';
            const tooltipWidth = Math.max(
                1,
                Math.min(
                    240,
                    core.context.canvas.width / core.pixelRatio,
                    measureTextWidth(text, canvasFont(14)) + 16,
                ),
            );
            const tooltipLines = measureLines(
                (value) => measureTextWidth(value, canvasFont(14)),
                text,
                Math.max(1, tooltipWidth - 16),
                Math.max(1, Math.floor((core.context.canvas.height / core.pixelRatio - 16) / 18)),
            );
            const content: VNode = tooltip
                ? {
                      type: 'popoverContent',
                      key: null,
                      props: {
                          width: tooltipWidth,
                          height: Math.max(
                              1,
                              Math.min(
                                  core.context.canvas.height / core.pixelRatio,
                                  tooltipLines.length * 18 + 16,
                              ),
                          ),
                          _tooltipLines: tooltipLines,
                      },
                      children: [],
                  }
                : children[1];
            for (const dimension of ['width', 'height'] as const) {
                const value = content.props[dimension];
                if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0)
                    throw new RangeError(
                        `PopoverContent ${dimension} must be a positive finite number.`,
                    );
            }
            children = [
                children[0],
                {
                    ...content,
                    props: {
                        ...content.props,
                        _popupContentManaged: true,
                        visible: open && props.disabled !== true,
                    },
                },
            ];
        }
        if (vnode.type === 'form') children = prepareForm(core, state, vnode, path);
        if (vnode.type === 'stack' || vnode.type === 'flex') {
            children = children.map((child) => ({
                ...child,
                props: {
                    ...child.props,
                    _stackUserX: number(child.props.x, 0),
                    _stackUserY: number(child.props.y, 0),
                },
            }));
        }
        if (vnode.type === 'scrollView') {
            for (const dimension of ['width', 'height'] as const) {
                const value = props[dimension];
                if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0)
                    throw new RangeError(
                        `ScrollView ${dimension} must be a positive finite number.`,
                    );
            }
            if (
                props.contentHeight !== undefined &&
                (typeof props.contentHeight !== 'number' ||
                    !Number.isFinite(props.contentHeight) ||
                    props.contentHeight < 0)
            )
                throw new RangeError(
                    'ScrollView contentHeight must be a non-negative finite number.',
                );
            state.activeScrollViewKeys.add(path);
            const scrollTop = requestedScrollTop(
                state,
                `scrollView:${path}`,
                'ScrollView',
                props.scrollTop,
                props.scrollDuration,
                state.scrollViewPositions.get(path) ?? 0,
            );
            state.scrollViewPositions.set(path, scrollTop);
            nextProps._gridStateKey = path;
            nextProps._gridWidth = props.width;
            nextProps._scrollTop = scrollTop;
            children = children.map((child) => ({
                ...child,
                props: {
                    ...child.props,
                    _gridBaseY: number(child.props.y, 0),
                    y: number(child.props.y, 0) - scrollTop,
                },
            }));
        }
        if (vnode.type === 'grid') {
            const stateKey = path;
            if (props.virtual === true && typeof props.height !== 'number') {
                throw new RangeError('Virtual Grid requires a positive finite height.');
            }
            let virtualLayout =
                props.virtual === true ? state.virtualGridLayouts.get(stateKey) : undefined;
            if (virtualLayout && virtualLayout.token !== props._gridCacheToken) {
                virtualLayout = undefined;
            }
            if (props.virtual === true) state.activeVirtualGridKeys.add(stateKey);
            if (props.virtual === true && !virtualLayout) {
                virtualLayout = createVirtualGridLayout(vnode);
                state.virtualGridLayouts.set(stateKey, virtualLayout);
            }
            const layout = virtualLayout ?? layoutGridChildren(vnode);
            const maxScroll =
                typeof props.height === 'number'
                    ? Math.max(0, layout.contentHeight - props.height)
                    : 0;
            const requested = requestedScrollTop(
                state,
                `grid:${path}`,
                'Grid',
                props.scrollTop,
                props.scrollDuration,
                state.gridScrollPositions.get(stateKey) ?? 0,
            );
            const scrollTop = Math.max(0, Math.min(maxScroll, requested));
            state.gridScrollPositions.set(stateKey, scrollTop);
            nextProps._gridStateKey = stateKey;
            nextProps._gridWidth = layout.width;
            nextProps._gridContentHeight = layout.contentHeight;
            nextProps._scrollTop = scrollTop;
            children =
                'entries' in layout
                    ? visibleGridChildren(
                          layout,
                          scrollTop,
                          number(props.height, 0),
                          number(props.cellHeight, DEFAULT_GRID_CELL_HEIGHT) + number(props.gap, 0),
                      )
                    : layout.children.map((child) => ({
                          ...child,
                          props: {
                              ...child.props,
                              _gridBaseY: child.props.y,
                              y: number(child.props.y, 0) - scrollTop,
                          },
                      }));
        }
        if (vnode.type === 'dialog') {
            nextProps._viewportWidth = core.context.canvas.width / core.pixelRatio;
            nextProps._viewportHeight = core.context.canvas.height / core.pixelRatio;
            const dialogWidth = number(props.width, 420);
            const dialogHeight = number(props.height, 240);
            const panelX = (number(nextProps._viewportWidth, 0) - dialogWidth) / 2;
            const panelY = (number(nextProps._viewportHeight, 0) - dialogHeight) / 2;
            nextProps._dialogPanelX = panelX;
            nextProps._dialogPanelY = panelY;
            children = translateChildren(
                children,
                panelX + 24,
                panelY + (props.title == null ? 8 : 64),
            );
        } else if (vnode.type === 'tabs') {
            const items = children.filter((child) => child.type === 'tabItem');
            const stateKey = `${path}:${keyForState(props, 'defaultActiveKey')}`;
            const activeKey = activeTabKey(state, stateKey, props, items);
            nextProps._activeKey = activeKey;
            nextProps._tabItems = items.map((item) => ({
                title: item.props.title,
                icon: item.props.icon,
                disabled: item.props.disabled,
                selected: item.props.id === activeKey,
            }));
            const headerHeight = number(props.headerHeight, 40);
            children = children.map((item) => ({
                ...item,
                props: {
                    ...item.props,
                    visible:
                        item.type !== 'tabItem' ||
                        (item.props.visible !== false && item.props.id === activeKey),
                    _userVisible: item.props._userVisible ?? item.props.visible !== false,
                },
                children:
                    item.type === 'tabItem'
                        ? setVNodeVisibility(
                              translateChildren(item.children, 0, headerHeight),
                              item.props.visible !== false && item.props.id === activeKey,
                          )
                        : item.children,
            }));
            nextProps._stateKey = stateKey;
        } else if (vnode.type === 'carousel') {
            const items = children.filter((child) => child.type === 'carouselItem');
            const stateKey = path;
            const controlled = props.activeIndex;
            const requested =
                typeof controlled === 'number' && Number.isInteger(controlled)
                    ? controlled
                    : (state.carouselSelections.get(stateKey) ??
                      (typeof props.defaultActiveIndex === 'number'
                          ? props.defaultActiveIndex
                          : 0));
            let selected = requested;
            let transition = state.carouselTransitions.get(stateKey);
            if (transition && controlled !== undefined && requested !== transition.to) {
                state.carouselTransitions.delete(stateKey);
                transition = undefined;
            }
            const activeIndex = items.length
                ? Math.max(0, Math.min(items.length - 1, selected))
                : 0;
            if (transition && (transition.from >= items.length || transition.to >= items.length)) {
                state.carouselTransitions.delete(stateKey);
                transition = undefined;
            }
            if (transition) selected = transition.to;
            if (props.activeIndex === undefined)
                state.carouselSelections.set(stateKey, activeIndex);
            nextProps._stateKey = stateKey;
            nextProps._activeIndex = transition ? transition.to : activeIndex;
            nextProps._itemCount = items.length;
            nextProps._transitionProgress = transition
                ? transitionProgress(transition, state.currentFrameTime)
                : 1;
            const progress = number(nextProps._transitionProgress, 1);
            const eased = progress * progress * (3 - 2 * progress);
            children = children.map((item) => ({
                ...item,
                props: {
                    ...item.props,
                    _carouselBaseX: item.props._carouselBaseX ?? number(item.props.x, 0),
                    _carouselBaseY: item.props._carouselBaseY ?? number(item.props.y, 0),
                    x:
                        item.type === 'carouselItem'
                            ? number(item.props._carouselBaseX, number(item.props.x, 0)) +
                              (props.vertical === true
                                  ? 0
                                  : carouselItemOffset(
                                        items.indexOf(item),
                                        transition,
                                        eased,
                                        number(props.width, 300),
                                    ))
                            : item.props.x,
                    y:
                        item.type === 'carouselItem'
                            ? number(item.props._carouselBaseY, number(item.props.y, 0)) +
                              (props.vertical === true
                                  ? carouselItemOffset(
                                        items.indexOf(item),
                                        transition,
                                        eased,
                                        number(props.height, 180),
                                    )
                                  : 0)
                            : item.props.y,
                    visible:
                        item.type !== 'carouselItem' ||
                        (item.props.visible !== false &&
                            (transition
                                ? items.indexOf(item) === transition.from ||
                                  items.indexOf(item) === transition.to
                                : items[activeIndex] === item)),
                    _userVisible: item.props._userVisible ?? item.props.visible !== false,
                },
                children:
                    item.type === 'carouselItem'
                        ? setVNodeVisibility(
                              item.children,
                              item.props.visible !== false &&
                                  (transition
                                      ? items.indexOf(item) === transition.from ||
                                        items.indexOf(item) === transition.to
                                      : items[activeIndex] === item),
                          )
                        : item.children,
            }));
        } else if (vnode.type === 'collapse') {
            const stateKey = `${path}:${keyForState(props, 'defaultActiveKeys')}`;
            const activeKeys = activeCollapseKeys(state, stateKey, props);
            const headerHeight = number(props.headerHeight, 40);
            const width = number(props.width, 300);
            let top = 0;
            children = children.map((item) => {
                if (item.type !== 'collapseItem') return item;
                item = {
                    ...item,
                    children: item.children.map((child) => skipNullishNode(child, item.type)),
                };
                const expanded = activeKeys.has(String(item.props.id ?? ''));
                const bodyHeight = resolveCollapseBody(item);
                const contentHeight = expanded ? bodyHeight : 0;
                const result: VNode = {
                    ...item,
                    props: {
                        ...item.props,
                        x: number(item.props.x, 0),
                        y: top + number(item.props.y, 0),
                        _userY: number(item.props.y, 0),
                        visible: item.props.visible !== false,
                        _userVisible: item.props._userVisible ?? item.props.visible !== false,
                        _expanded: expanded,
                        _collapseWidth: width,
                        _collapseHeaderHeight: headerHeight,
                        _collapseBorderRadius: Math.max(0, number(props.borderRadius, 8)),
                        _collapseBodyHeight: bodyHeight,
                        backgroundColor: item.props.backgroundColor ?? props.backgroundColor,
                        textColor: item.props.textColor ?? props.textColor,
                        borderColor: item.props.borderColor ?? props.borderColor,
                    },
                    children: setVNodeVisibility(
                        translateChildren(item.children, 0, headerHeight),
                        expanded && item.props.visible !== false,
                    ),
                };
                top += headerHeight + contentHeight;
                return result;
            });
            nextProps._stateKey = stateKey;
            nextProps._activeKeys = [...activeKeys];
        } else if (vnode.type === 'menu') {
            validateMenuProps(props);
            const stateKey = `${path}:${keyForState(props, 'defaultExpandedKeys')}`;
            const expandedKeys = Array.isArray(props.expandedKeys)
                ? new Set(
                      props.expandedKeys.filter((key): key is string => typeof key === 'string'),
                  )
                : (state.menuExpandedKeys.get(stateKey) ??
                  new Set((props.defaultExpandedKeys as string[] | undefined) ?? []));
            if (props.expandedKeys === undefined)
                state.menuExpandedKeys.set(stateKey, expandedKeys);

            const selectedKey =
                typeof props.selectedKey === 'string'
                    ? props.selectedKey
                    : (state.menuSelectedKeys.get(stateKey) ??
                      (typeof props.defaultSelectedKey === 'string'
                          ? props.defaultSelectedKey
                          : undefined));
            if (props.selectedKey === undefined && selectedKey !== undefined)
                state.menuSelectedKeys.set(stateKey, selectedKey);

            nextProps._menuStateKey = stateKey;
            nextProps._menuScrollRequestKey = `menu:${path}`;
            nextProps._menuExpandedKeys = [...expandedKeys];
            nextProps._menuSelectedKey = selectedKey;
            nextProps._menuScrollTop = requestedScrollTop(
                state,
                `menu:${path}`,
                'Menu',
                props.scrollTop,
                props.scrollDuration,
                state.menuScrollPositions.get(stateKey) ?? 0,
            );
            const metrics = menuMetrics(nextProps as unknown as MenuDrawProps);
            nextProps._menuScrollTop = metrics.scrollTop;
            state.menuScrollPositions.set(stateKey, metrics.scrollTop);
        }
        return {
            ...vnode,
            props: nextProps,
            children: prepare(
                core,
                state,
                children,
                transform,
                visible,
                path,
                descriptions,
                vnode.type,
            ),
        };
    });
}
