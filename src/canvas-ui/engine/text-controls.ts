import type { SceneNode } from '../scene';
import type { InputEvents, TextControlProps } from '../types';
import { activeDialog, textControlLayout } from './nodes';
import type { EngineCore, EngineState, TextControlDescription } from './state';
import { validateDateBounds } from '../components/DatePicker/logic';
import { invertPoint, nodeTransform } from './transform';
import { popupFocusChange } from './popup';
import { syncNumberControl } from './number-input';
import { number } from '../components/draw-utils';
import { isInputKind } from '../components/shared';

/**
 * Keeps the off-canvas DOM input overlay (text inputs / textareas / date pickers)
 * in sync with the scene graph: mount/update/teardown bridges and push value,
 * focus and scroll state back into the corresponding {@link SceneNode}s.
 */

export function syncTextControls(
    core: EngineCore,
    state: EngineState,
    descriptions: TextControlDescription[],
    changed: () => void,
): void {
    const nodes = new Map<string, SceneNode>();
    core.scene.traverse((node) => {
        const id = node.props._canvasInputId;
        if (typeof id === 'string') nodes.set(id, node);
    });

    const activeIds = new Set(descriptions.map((item) => item.id));
    for (const [id, mounted] of state.textControls) {
        if (!activeIds.has(id) || nodes.get(id) !== mounted.node) {
            mounted.dispose();
            state.textControls.delete(id);
            state.inputValues.delete(id);
            state.numberInputs.delete(id);
        }
    }

    const modal = activeDialog(core.scene);
    for (const description of descriptions) {
        const node = nodes.get(description.id);
        if (!node) continue;
        if (node.type === 'datePicker') {
            validateDateBounds(node.props.minDate, node.props.maxDate);
        }
        const layout = textControlLayout(
            node,
            {
                ...description.layout,
                width:
                    node.props._flexDimension === 'width'
                        ? number(node.props.width, description.layout.width)
                        : description.layout.width,
                height:
                    node.props._flexDimension === 'height'
                        ? number(node.props.height, description.layout.height)
                        : description.layout.height,
                transform: nodeTransform(node),
            },
            modal,
        );
        if (node.type === 'inputNumber') {
            syncNumberControl(core, state, node, description, layout, changed);
            continue;
        }
        const value =
            description.props.value ??
            state.inputValues.get(description.id) ??
            description.props.defaultValue ??
            '';
        node.setProps({
            value,
            _canvasInputId: description.id,
            _controlledValue: description.props.value !== undefined,
            _nativeEmailCaret: isInputKind(node.type) && core.inputBridge.nativeEmailCaret === true,
            _wordWrap: node.type === 'textarea' && core.inputBridge.nativeTextareaWordWrap === true,
            _nativeText:
                (node.type === 'textarea' || isInputKind(node.type)) &&
                core.inputBridge.nativeTextControls === true,
        });

        const mounted = state.textControls.get(description.id);
        if (mounted) {
            mounted.layout = layout;
            core.inputBridge.update(description.id, { ...description.props, value }, layout);
            continue;
        }

        const events: InputEvents = {
            input: (nextValue, cursor) => {
                if (node.props.disabled || (isInputKind(node.type) && node.props.readOnly)) return;
                if (node.props._controlledValue !== true)
                    state.inputValues.set(description.id, nextValue);
                node.setProps({
                    value: nextValue,
                    cursorPos: cursor,
                    _selectionActive: false,
                    _selectionEnd: undefined,
                });
                const callback = node.props.onChange;
                if (typeof callback === 'function') callback(nextValue);
                if (isInputKind(node.type) && node.props.clearable) changed();
            },
            selection: (cursor, selectionEnd) =>
                node.setProps({
                    cursorPos: cursor,
                    _selectionActive: selectionEnd !== undefined && selectionEnd > cursor,
                    _selectionEnd: selectionEnd,
                }),
            focus: () => {
                node.setProps({ focused: true });
                popupFocusChange(core, state, node, true);
                const callback = node.props.onFocus;
                if (typeof callback === 'function') callback();
            },
            blur: () => {
                node.setProps({ focused: false });
                popupFocusChange(core, state, node, false);
                const callback = node.props.onBlur;
                if (typeof callback === 'function') callback();
            },
            nativeCaret: (enabled) => {
                if (
                    (isInputKind(node.type) || node.type === 'textarea') &&
                    node.props._nativeCaret !== enabled
                )
                    node.setProps({ _nativeCaret: enabled });
            },
            horizontalScroll: (scrollLeft) => {
                if (node.props._scrollLeft !== scrollLeft)
                    node.setProps({ _scrollLeft: scrollLeft });
            },
            textareaLayout: (snapshot) => {
                if (
                    node.type === 'textarea' &&
                    snapshot.text === String(node.props.value || node.props.placeholder || '')
                )
                    node.setProps({ _textareaLayout: snapshot });
            },
            scroll: (scrollTop, scrollHeight, clientHeight, clientWidth) => {
                if (
                    node.props._scrollTop === scrollTop &&
                    node.props._scrollHeight === scrollHeight &&
                    node.props._scrollClientHeight === clientHeight &&
                    node.props._scrollClientWidth === clientWidth
                )
                    return;
                node.setProps({
                    _scrollTop: scrollTop,
                    _scrollHeight: scrollHeight,
                    _scrollClientHeight: clientHeight,
                    _scrollClientWidth: clientWidth,
                });
            },
        };
        const dispose = core.inputBridge.mount(
            description.id,
            { ...description.props, value },
            layout,
            events,
        );
        state.textControls.set(description.id, {
            node,
            dispose,
            layout,
            clear: () => {
                if (node.props.disabled || node.props.readOnly || !node.props.value) return;
                events.input('', 0);
                const current = state.textControls.get(description.id);
                if (current) {
                    core.inputBridge.update(
                        description.id,
                        node.props as unknown as TextControlProps,
                        current.layout,
                    );
                    core.inputBridge.focus?.(description.id);
                }
            },
        });
    }
}

export function updateTextControlVisibility(
    core: EngineCore,
    state: EngineState,
    skipStillHidden = false,
    scrollRoot?: SceneNode,
): void {
    const modal = activeDialog(core.scene);
    const scrollTransform = scrollRoot ? nodeTransform(scrollRoot) : undefined;
    for (const mounted of state.textControls.values()) {
        const wasVisible = mounted.layout.visible;
        let insideScroll = false;
        let insideCollapse = false;
        let popup = false;
        for (let parent = mounted.node.parent; parent; parent = parent.parent) {
            if (parent.type === 'collapseItem') insideCollapse = true;
            if (scrollRoot && parent.type === 'popoverContent') popup = true;
            if (scrollRoot && parent === scrollRoot) {
                insideScroll = true;
                break;
            }
        }
        const layout = {
            ...mounted.layout,
            width:
                mounted.node.props._flexDimension === 'width'
                    ? number(mounted.node.props.width, mounted.layout.width)
                    : mounted.layout.width,
            height:
                mounted.node.props._flexDimension === 'height'
                    ? number(mounted.node.props.height, mounted.layout.height)
                    : mounted.layout.height,
            transform:
                insideScroll || insideCollapse
                    ? nodeTransform(mounted.node)
                    : mounted.layout.transform,
            visible: true,
        };
        if (
            skipStillHidden &&
            !wasVisible &&
            insideScroll &&
            !popup &&
            scrollRoot?.type === 'scrollView' &&
            scrollTransform
        ) {
            const [a, b, c, d, e, f] = layout.transform;
            const corners = [
                invertPoint(e, f, scrollTransform),
                invertPoint(e + a * layout.width, f + b * layout.width, scrollTransform),
                invertPoint(e + c * layout.height, f + d * layout.height, scrollTransform),
                invertPoint(
                    e + a * layout.width + c * layout.height,
                    f + b * layout.width + d * layout.height,
                    scrollTransform,
                ),
            ];
            const width = number(scrollRoot.props.width, 0);
            const height = number(scrollRoot.props.height, 0);
            if (
                width > 0 &&
                height > 0 &&
                corners.every((point) => point !== null) &&
                (corners.every((point) => point !== null && point.x < 0) ||
                    corners.every((point) => point !== null && point.x > width) ||
                    corners.every((point) => point !== null && point.y < 0) ||
                    corners.every((point) => point !== null && point.y > height))
            ) {
                mounted.layout = { ...layout, visible: false };
                continue;
            }
        }
        mounted.layout = textControlLayout(mounted.node, layout, modal);
        if (skipStillHidden && !wasVisible && !mounted.layout.visible) continue;
        core.inputBridge.update(
            String(mounted.node.props._canvasInputId),
            mounted.node.props as unknown as TextControlProps,
            mounted.layout,
        );
    }
}

export function removeTextControls(state: EngineState, node: SceneNode): void {
    node.children.forEach((child) => removeTextControls(state, child));
    const id = node.props._canvasInputId;
    if (typeof id === 'string') {
        state.textControls.get(id)?.dispose();
        state.textControls.delete(id);
        state.inputValues.delete(id);
        state.numberInputs.delete(id);
    }
}
