import type { SceneNode } from '../scene';
import type { InputEvents, TextControlProps } from '../types';
import { activeDialog, textControlLayout } from './nodes';
import type { EngineCore, EngineState, TextControlDescription } from './state';
import { validateDateBounds } from '../components/DatePicker/logic';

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
        }
    }

    const modal = activeDialog(core.scene);
    for (const description of descriptions) {
        const node = nodes.get(description.id);
        if (!node) continue;
        if (node.type === 'datePicker') {
            validateDateBounds(node.props.minDate, node.props.maxDate);
        }
        const layout = textControlLayout(node, description.layout, modal);
        const value =
            description.props.value ??
            state.inputValues.get(description.id) ??
            description.props.defaultValue ??
            '';
        node.setProps({
            ...node.props,
            ...description.props,
            value,
            _canvasInputId: description.id,
            _controlledValue: description.props.value !== undefined,
            _nativeEmailCaret: node.type === 'input' && core.inputBridge.nativeEmailCaret === true,
        });

        const mounted = state.textControls.get(description.id);
        if (mounted) {
            mounted.layout = layout;
            core.inputBridge.update(description.id, { ...description.props, value }, layout);
            continue;
        }

        const events: InputEvents = {
            input: (nextValue, cursor) => {
                if (node.props.disabled || (node.type === 'input' && node.props.readOnly)) return;
                if (node.props._controlledValue !== true)
                    state.inputValues.set(description.id, nextValue);
                node.setProps({ value: nextValue, cursorPos: cursor, _selectionActive: false });
                const callback = node.props.onChange;
                if (typeof callback === 'function') callback(nextValue);
                if (node.type === 'input' && node.props.clearable) changed();
            },
            selection: (cursor, selectionEnd) =>
                node.setProps({
                    cursorPos: cursor,
                    _selectionActive: selectionEnd !== undefined && selectionEnd > cursor,
                }),
            focus: () => {
                node.setProps({ focused: true });
                const callback = node.props.onFocus;
                if (typeof callback === 'function') callback();
            },
            blur: () => {
                node.setProps({ focused: false });
                const callback = node.props.onBlur;
                if (typeof callback === 'function') callback();
            },
            nativeCaret: (enabled) => {
                if (
                    (node.type === 'input' || node.type === 'textarea') &&
                    node.props._nativeCaret !== enabled
                )
                    node.setProps({ _nativeCaret: enabled });
            },
            horizontalScroll: (scrollLeft) => {
                if (node.props._scrollLeft !== scrollLeft)
                    node.setProps({ _scrollLeft: scrollLeft });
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

export function updateTextControlVisibility(core: EngineCore, state: EngineState): void {
    const modal = activeDialog(core.scene);
    for (const mounted of state.textControls.values()) {
        mounted.layout = textControlLayout(
            mounted.node,
            { ...mounted.layout, visible: true },
            modal,
        );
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
    }
}
