import { activateButton, setButtonPressed } from '../components/Button';
import { alertCloseBounds, closeAlert } from '../components/Alert';
import {
    checkboxSelection,
    choiceOptions,
    optionLayoutWidth,
    radioSelection,
} from '../components/ChoiceGroup';
import {
    clearDropdown,
    dropdownMetrics,
    normalizeDropdownOptions,
    selectDropdownOption,
} from '../components/Dropdown';
import { number } from '../components/draw-utils';
import {
    isSliderKind,
    isSwitchKind,
    isRadioKind,
    isCheckboxKind,
    isInputKind,
} from '../components/shared';
import { selectGlassTab } from '../glass-components/GlassTabs';
import { toggleSwitch } from '../components/Switch';
import { sceneNodesByType, sceneNodesInOrder, type SceneNode } from '../scene';
import type { AccessibilitySnapshot, AccessibleControl, InputLayout } from '../types';
import type { EngineCore, EngineState } from './state';
import {
    activeDialog,
    controlSize,
    hasVisibleAncestors,
    isDescendantOf,
    textControlLayout,
} from './nodes';
import { popupFocusChange, popupForNode, setPopupOpen } from './popup';
import { multiplyTransform, nodeTransform } from './transform';
import { chooseUploadFiles, removeUploadFile } from './uploads';
import { UPLOAD_ROW_HEIGHT } from '../components/Upload';
import { activateMenuRow, setGridScroll } from './interaction';
import { NUMBER_BUTTON_WIDTH } from '../components/InputNumber';
import { inputClearBounds } from '../components/Input/size';
import { menuMetrics } from '../components/Menu/logic';
import type { MenuDrawProps } from '../components/Menu';

const ids = new WeakMap<SceneNode, string>();
let nextId = 0;

export function accessibilityId(node: SceneNode): string {
    let id = ids.get(node);
    if (!id) {
        id = `canvas-control-${++nextId}`;
        ids.set(node, id);
    }
    return id;
}

function label(node: SceneNode, fallback: string): string {
    return typeof node.props.ariaLabel === 'string' && node.props.ariaLabel.trim()
        ? node.props.ariaLabel
        : fallback;
}

function error(node: SceneNode): string | undefined {
    return typeof node.props._formError === 'string' && node.props._formError
        ? node.props._formError
        : undefined;
}

function layout(node: SceneNode, modal: SceneNode | null): InputLayout {
    return textControlLayout(
        node,
        { ...controlSize(node), transform: nodeTransform(node), visible: true },
        modal,
    );
}

export function accessibilitySnapshot(
    core: EngineCore,
    state: EngineState,
    changed: () => void,
    functionalOnly = false,
    numberSteppersOnly = false,
): AccessibilitySnapshot {
    const scene = core.scene;
    const modal = activeDialog(scene);
    const controls: AccessibleControl[] = [];
    const dropdownPopups: NonNullable<AccessibilitySnapshot['dropdownPopups']> = [];
    const alerts: NonNullable<AccessibilitySnapshot['alerts']> = [];
    const order: string[] = [];
    let currentNode: SceneNode | null = null;
    const add = (control: AccessibleControl, functional = false) => {
        if (functionalOnly && control.kind !== 'search' && !control.pressedFeedback && !functional)
            return;
        if (!control.layout.visible) return;
        const node = currentNode;
        const popup = node ? popupForNode(node) : null;
        if (node && popup) {
            const previousBlur = control.blur;
            control.focus = () => popupFocusChange(core, state, node, true);
            control.blur = () => {
                popupFocusChange(core, state, node, false);
                previousBlur?.();
            };
            const trigger = popup.children[0];
            const activate = control.activate;
            if (popup.type === 'popover' && (node === trigger || isDescendantOf(node, trigger)))
                control.expanded = popup.props._popupOpen === true;
            if (
                popup.type === 'popover' &&
                popup.props.trigger !== 'hover' &&
                activate &&
                (node === trigger || isDescendantOf(node, trigger))
            ) {
                control.activate = () => {
                    setPopupOpen(core, state, popup, popup.props._popupOpen !== true);
                    activate();
                };
            }
        }
        controls.push(control);
        order.push(control.id);
    };
    const action = (callback: () => void) => () => {
        callback();
        changed();
    };

    sceneNodesByType(
        scene,
        ...(numberSteppersOnly
            ? (['inputNumber'] as const)
            : functionalOnly
              ? (['dropdown', 'inputNumber', 'input', 'glassInput'] as const)
              : ([
                    'input',
                    'glassInput',
                    'inputNumber',
                    'textarea',
                    'datePicker',
                    'alert',
                    'scrollView',
                    'button',
                    'glassButton',
                    'upload',
                    'switch',
                    'glassSwitch',
                    'radio',
                    'glassRadio',
                    'glassTabs',
                    'checkbox',
                    'glassCheckbox',
                    'slider',
                    'glassSlider',
                    'dropdown',
                    'menu',
                ] as const)),
    ).forEach((node) => {
        if (!hasVisibleAncestors(node)) return;
        currentNode = node;
        const id = accessibilityId(node);
        if (
            isInputKind(node.type) ||
            node.type === 'inputNumber' ||
            node.type === 'textarea' ||
            node.type === 'datePicker'
        ) {
            const inputId = node.props._canvasInputId;
            if (!functionalOnly && typeof inputId === 'string' && layout(node, modal).visible)
                order.push(inputId);
            if (node.type === 'inputNumber' && typeof inputId === 'string') {
                const { width, height } = controlSize(node);
                for (const [direction, offset, text] of [
                    [1, 0, 'Increase'],
                    [-1, height / 2, 'Decrease'],
                ] as const) {
                    const value = node.props._numberValue;
                    const bound = direction === 1 ? node.props.max : node.props.min;
                    add({
                        id: `${id}:${text}`,
                        kind: 'button',
                        label: `${text} ${label(node, String(node.props.placeholder || 'number'))}`,
                        disabled:
                            node.props.disabled === true ||
                            node.props.readOnly === true ||
                            (typeof value === 'number' &&
                                typeof bound === 'number' &&
                                (direction === 1 ? value >= bound : value <= bound)),
                        hidePointerFocusRing: true,
                        pointerInteractive: true,
                        pressedFeedback: true,
                        layout: textControlLayout(
                            node,
                            {
                                width: NUMBER_BUTTON_WIDTH,
                                height: height / 2,
                                transform: multiplyTransform(nodeTransform(node), {
                                    x: width - NUMBER_BUTTON_WIDTH,
                                    y: offset,
                                }),
                                visible: true,
                            },
                            modal,
                        ),
                        activate: action(() => state.textControls.get(inputId)?.step?.(direction)),
                    });
                }
            }
            if (
                isInputKind(node.type) &&
                typeof inputId === 'string' &&
                node.props.clearable &&
                node.props.value &&
                !node.props.disabled &&
                !node.props.readOnly
            ) {
                const { width, height } = controlSize(node);
                const clearBounds = inputClearBounds(width);
                add(
                    {
                        id: `${id}:clear`,
                        kind: 'button',
                        label: `Clear ${label(node, String(node.props.placeholder || 'input'))}`,
                        disabled: false,
                        pointerInteractive: true,
                        layout: textControlLayout(
                            node,
                            {
                                width: clearBounds.width,
                                height,
                                transform: multiplyTransform(nodeTransform(node), {
                                    x: clearBounds.x,
                                }),
                                visible: true,
                            },
                            modal,
                        ),
                        activate: action(() => state.textControls.get(inputId)?.clear()),
                    },
                    true,
                );
            }
            return;
        }
        const disabled = node.props.disabled === true;
        const blur =
            typeof node.props._formBlur === 'function'
                ? () => {
                      const callback = node.props._formBlur;
                      if (typeof callback === 'function') callback();
                  }
                : undefined;
        if (node.type === 'alert') {
            if (!layout(node, modal).visible) return;
            alerts.push({
                id,
                text: [node.props.title, node.props.description].filter(Boolean).join('. '),
                assertive: node.props.type === 'warning' || node.props.type === 'error',
            });
            if (node.props.closable === true) {
                const bounds = alertCloseBounds(node.props);
                add({
                    id: `${id}:close`,
                    kind: 'button',
                    label:
                        typeof node.props.closeLabel === 'string'
                            ? node.props.closeLabel
                            : 'Close alert',
                    disabled: false,
                    pointerInteractive: true,
                    layout: textControlLayout(
                        node,
                        {
                            width: bounds.width,
                            height: bounds.height,
                            transform: multiplyTransform(nodeTransform(node), {
                                x: bounds.x,
                                y: bounds.y,
                            }),
                            visible: true,
                        },
                        modal,
                    ),
                    activate: action(() =>
                        closeAlert(node, state.closedAlerts, core.refreshVirtualGrids),
                    ),
                });
            }
        } else if (node.type === 'scrollView') {
            const max = Math.max(
                0,
                number(node.props._gridContentHeight, 0) - number(node.props.height, 0),
            );
            if (max > 0) {
                add({
                    id,
                    kind: 'slider',
                    label: label(node, 'Scroll view'),
                    layout: layout(node, modal),
                    disabled: false,
                    vertical: true,
                    min: 0,
                    max,
                    step: 40,
                    value: number(node.props._scrollTop, 0),
                    change: (raw) => {
                        const value = Number(raw);
                        if (!Number.isFinite(value)) return;
                        if (setGridScroll(core, state, node, value)) changed();
                    },
                    keyDown: (key) => {
                        if (key === 'Enter') return;
                        const delta = key === 'ArrowDown' ? 40 : -40;
                        if (
                            setGridScroll(
                                core,
                                state,
                                node,
                                number(node.props._scrollTop, 0) + delta,
                            )
                        )
                            changed();
                    },
                });
            }
        } else if (isButtonKind(node.type)) {
            add({
                id,
                kind: 'button',
                label: label(node, String(node.props.text || 'Button')),
                layout: layout(node, modal),
                disabled,
                ...(core.inputBridge.requiresFunctionalControls
                    ? {
                          setPressed: (pressed: boolean) =>
                              setButtonPressed(node, pressed && node.props.disabled !== true),
                      }
                    : {}),
                activate: action(() => activateButton(node)),
            });
        } else if (node.type === 'upload') {
            const width = number(node.props.width, 120);
            const height = number(node.props.height, 40);
            const transform = nodeTransform(node);
            add({
                id,
                kind: 'button',
                label: label(node, String(node.props.text || 'Choose File')),
                layout: textControlLayout(node, { width, height, transform, visible: true }, modal),
                disabled,
                error:
                    error(node) ??
                    (typeof node.props._uploadError === 'string'
                        ? node.props._uploadError
                        : undefined),
                blur,
                activate: action(() => chooseUploadFiles(node, core)),
            });
            const files = Array.isArray(node.props.value) ? node.props.value : [];
            files.forEach((file: File, index: number) =>
                add({
                    id: `${id}:remove:${index}`,
                    kind: 'button',
                    label: `Remove ${file.name}`,
                    layout: textControlLayout(
                        node,
                        {
                            width: 24,
                            height: UPLOAD_ROW_HEIGHT,
                            transform: multiplyTransform(transform, {
                                x: width - 24,
                                y: height + index * UPLOAD_ROW_HEIGHT,
                            }),
                            visible: true,
                        },
                        modal,
                    ),
                    disabled,
                    activate: action(() => removeUploadFile(node, core, index)),
                }),
            );
        } else if (isSwitchKind(node.type)) {
            add({
                id,
                kind: 'switch',
                label: label(node, 'Switch'),
                layout: layout(node, modal),
                disabled,
                checked: Boolean(node.props.checked),
                error: error(node),
                blur,
                activate: action(() => {
                    if (!node.props.disabled) toggleSwitch(node);
                }),
            });
        } else if (
            isRadioKind(node.type) ||
            isCheckboxKind(node.type) ||
            node.type === 'glassTabs'
        ) {
            const options = choiceOptions(node.props.options);
            const glass = node.type === 'glassTabs';
            const horizontal = glass || node.props.direction !== 'vertical';
            const gap = glass ? 0 : number(node.props.gap, 12);
            const fontSize = number(node.props.fontSize, 14);
            const optionHeight = number(node.props.optionHeight, 28);
            const size = controlSize(node);
            let offset = 0;
            const occurrences = new Map<string, number>();
            options.forEach((option) => {
                const occurrence = occurrences.get(option.value) ?? 0;
                occurrences.set(option.value, occurrence + 1);
                const width = glass
                    ? size.width / options.length
                    : horizontal
                      ? optionLayoutWidth(option.label, fontSize)
                      : size.width;
                const height = horizontal ? size.height : optionHeight;
                const itemLayout = textControlLayout(
                    node,
                    {
                        width,
                        height,
                        transform: multiplyTransform(
                            nodeTransform(node),
                            horizontal ? { x: offset } : { y: offset },
                        ),
                        visible: true,
                    },
                    modal,
                );
                const selected = node.props.value;
                add({
                    id: `${id}:${JSON.stringify(option.value)}:${occurrence}`,
                    kind: isRadioKind(node.type) || glass ? 'radio' : 'checkbox',
                    label: label(node, '') ? `${label(node, '')}: ${option.label}` : option.label,
                    layout: itemLayout,
                    disabled: disabled || option.disabled === true,
                    checked: Array.isArray(selected)
                        ? selected.includes(option.value)
                        : selected === option.value,
                    group: id,
                    ...(glass ? { pointerInteractive: false } : {}),
                    ...(node.props._hidePointerFocusRing === true
                        ? { hidePointerFocusRing: true }
                        : {}),
                    error: error(node),
                    blur,
                    activate: action(() => {
                        if (node.props.disabled || option.disabled) return;
                        if (glass) {
                            selectGlassTab(node, option);
                            return;
                        }
                        const value = isRadioKind(node.type)
                            ? radioSelection(node.props.value, option)
                            : checkboxSelection(node.props.value, option);
                        if (value === undefined) return;
                        if (node.props._controlledValue !== true) node.setProps({ value });
                        const callback = node.props.onChange;
                        if (typeof callback === 'function') callback(value);
                    }),
                });
                offset += (horizontal ? width : optionHeight) + gap;
            });
        } else if (isSliderKind(node.type)) {
            const min = number(node.props.min, 0);
            const max = number(node.props.max, 100);
            add({
                id,
                kind: 'slider',
                label: label(node, 'Slider'),
                layout: layout(node, modal),
                disabled: disabled || max <= min,
                min,
                max,
                step: Math.max(Number.EPSILON, number(node.props.step, 1)),
                value: number(node.props.value, min),
                error: error(node),
                blur,
                change: (raw) => {
                    const value = Number(raw);
                    if (
                        !Number.isFinite(value) ||
                        node.props.disabled ||
                        node.props.value === value
                    )
                        return;
                    node.setProps({ value });
                    const callback = node.props.onChange;
                    if (typeof callback === 'function') callback(value);
                    changed();
                },
            });
        } else if (node.type === 'dropdown') {
            const name = label(node, String(node.props.placeholder || 'Select'));
            const width = number(node.props.width, 200);
            const height = number(node.props.height, 36);
            const transform = nodeTransform(node);
            if (core.inputBridge.requiresFunctionalControls && node.props.open && !disabled) {
                const popupHeight = dropdownMetrics(node.props).popupHeight;
                const popupLayout = textControlLayout(
                    node,
                    {
                        width,
                        height: popupHeight,
                        transform: multiplyTransform(transform, { y: height }),
                        visible: true,
                    },
                    modal,
                );
                if (popupHeight > 0 && popupLayout.visible)
                    dropdownPopups.push({ id, layout: popupLayout });
            }
            add({
                id,
                kind: 'select',
                label: name,
                layout: layout(node, modal),
                disabled,
                value: String(node.props.value ?? ''),
                options: normalizeDropdownOptions(node.props.options),
                error: error(node),
                blur,
                change: (value) => {
                    if (node.props.disabled) return;
                    const option = normalizeDropdownOptions(node.props.options).find(
                        (item) => item.value === value,
                    );
                    if (!option || option.disabled) return;
                    selectDropdownOption(node, option);
                    changed();
                },
            });
            if (node.props.clearable && node.props.value)
                add({
                    id: `${id}:clear`,
                    kind: 'button',
                    label: `Clear ${name}`,
                    disabled,
                    layout: textControlLayout(
                        node,
                        {
                            width: 24,
                            height,
                            transform: multiplyTransform(transform, { x: width - 48 }),
                            visible: true,
                        },
                        modal,
                    ),
                    activate: action(() => clearDropdown(node)),
                });
            if (node.props.searchable) {
                if (!node.props.open)
                    add({
                        id: `${id}:open-search`,
                        kind: 'button',
                        label: `Search ${name}`,
                        disabled,
                        layout: layout(node, modal),
                        activate: action(() =>
                            node.setProps({
                                open: true,
                                _search: '',
                                _optionScroll: 0,
                                _activeOption: -1,
                            }),
                        ),
                    });
                else {
                    add({
                        id: `${id}:search`,
                        kind: 'search',
                        label: `Search ${name}`,
                        disabled,
                        value: String(node.props._search ?? ''),
                        layout: textControlLayout(
                            node,
                            {
                                width: Math.max(0, width - 2),
                                height: Math.max(0, height - 1),
                                transform: multiplyTransform(transform, { x: 1, y: height + 1 }),
                                visible: true,
                            },
                            modal,
                        ),
                        change: (value) => {
                            node.setProps({
                                _search: value,
                                _optionScroll: 0,
                                _activeOption: -1,
                                _hoverOption: -1,
                            });
                            if (state.hoveredDropdown === node) state.hoveredDropdown = null;
                            changed();
                        },
                        keyDown: (key) => {
                            if (node.props.disabled) return;
                            const metrics = dropdownMetrics(node.props);
                            const active = number(node.props._activeOption, -1);
                            if (key === 'Enter') {
                                const option = metrics.options[active];
                                if (option && !option.disabled) {
                                    selectDropdownOption(node, option);
                                    changed();
                                }
                                return;
                            }
                            const direction = key === 'ArrowDown' ? 1 : -1;
                            let next =
                                active < 0 && direction < 0 ? metrics.options.length : active;
                            do {
                                next += direction;
                            } while (
                                next >= 0 &&
                                next < metrics.options.length &&
                                metrics.options[next].disabled
                            );
                            if (next < 0 || next >= metrics.options.length) return;
                            const top = next * metrics.rowHeight;
                            const scroll = Math.max(
                                0,
                                Math.min(
                                    metrics.maxScroll,
                                    Math.max(
                                        top + metrics.rowHeight - metrics.listHeight,
                                        Math.min(metrics.scroll, top),
                                    ),
                                ),
                            );
                            node.setProps({
                                _activeOption: next,
                                _optionScroll: scroll,
                                _hoverOption: -1,
                            });
                            if (state.hoveredDropdown === node) state.hoveredDropdown = null;
                            changed();
                        },
                        close: action(() => {
                            if (state.hoveredDropdown === node) state.hoveredDropdown = null;
                            node.setProps({
                                open: false,
                                _search: '',
                                _optionScroll: 0,
                                _activeOption: -1,
                                _hoverOption: -1,
                            });
                        }),
                    });
                }
            }
        } else if (node.type === 'menu') {
            const metrics = menuMetrics(node.props as unknown as MenuDrawProps);
            const expandedKeys = new Set(node.props._menuExpandedKeys as string[] | undefined);
            const transform = nodeTransform(node);
            metrics.rows.forEach((row, index) => {
                const y = index * metrics.itemHeight - metrics.scrollTop;
                if (y < 0 || y + metrics.itemHeight > metrics.height) return;
                add({
                    id: `${id}:${row.item.key}`,
                    kind: 'button',
                    label: row.item.label,
                    group: label(node, 'Menu'),
                    layout: textControlLayout(
                        node,
                        {
                            width: metrics.width,
                            height: metrics.itemHeight,
                            transform: multiplyTransform(transform, { y }),
                            visible: true,
                        },
                        modal,
                    ),
                    disabled: disabled || row.item.disabled === true,
                    ...(row.hasChildren ? { expanded: expandedKeys.has(row.item.key) } : {}),
                    activate: action(() => activateMenuRow(state, node, row.item)),
                });
            });
        }
    });

    if (modal && !functionalOnly && modal.props.footer !== null) {
        const nodes = sceneNodesInOrder(scene);
        for (let index = nodes.length - 1; index >= 0; index--) {
            if (hasVisibleAncestors(nodes[index])) {
                currentNode = nodes[index];
                break;
            }
        }
        const width = number(modal.props.width, 420);
        const height = number(modal.props.height, 240);
        const x = number(modal.props._dialogPanelX, 0);
        const y = number(modal.props._dialogPanelY, 0);
        const transform = nodeTransform(modal);
        const dialogActions = [
            ...(modal.props.hideCancelButton === true ? [] : [['cancel', 196, 'Cancel'] as const]),
            ['confirm', 104, 'OK'] as const,
        ];
        for (const [kind, offset, fallback] of dialogActions) {
            add({
                id: `${accessibilityId(modal)}-${kind}`,
                kind: 'button',
                label: String(
                    modal.props[kind === 'cancel' ? 'cancelText' : 'confirmText'] ?? fallback,
                ),
                layout: {
                    width: 80,
                    height: 32,
                    visible: true,
                    transform: multiplyTransform(transform, {
                        x: x + width - offset,
                        y: y + height - 44,
                    }),
                },
                disabled: modal.props.disabled === true,
                activate: action(() => {
                    const callback = modal.props[kind === 'cancel' ? 'onCancel' : 'onConfirm'];
                    if (typeof callback === 'function') callback();
                }),
            });
        }
    }
    return {
        controls,
        order,
        alerts,
        ...(core.inputBridge.requiresFunctionalControls ? { dropdownPopups } : {}),
        dialog:
            modal && !functionalOnly
                ? {
                      id: accessibilityId(modal),
                      label: label(modal, String(modal.props.title ?? 'Dialog')),
                      cancel: () => {
                          const callback = modal.props.onCancel;
                          if (typeof callback === 'function') callback();
                          changed();
                      },
                  }
                : undefined,
    };
}
import { isButtonKind } from '../components/shared';
