import { clampNumber, parseNumberDraft, stepNumber } from '../components/InputNumber';
import type { SceneNode } from '../scene';
import type { InputEvents, InputLayout, TextControlProps } from '../types';
import { popupFocusChange } from './popup';
import type { EngineCore, EngineState, NumberInputState, TextControlDescription } from './state';

function numberValue(value: unknown): number | null {
    return typeof value === 'number' ? value : null;
}

function display(value: number | null): string {
    return value === null ? '' : String(value);
}

export function syncNumberControl(
    core: EngineCore,
    state: EngineState,
    node: SceneNode,
    description: TextControlDescription,
    layout: InputLayout,
    changed: () => void,
): void {
    const id = description.id;
    const external = node.props.value === undefined ? undefined : numberValue(node.props.value);
    let current = state.numberInputs.get(id);
    if (!current) {
        const value = external !== undefined ? external : numberValue(node.props.defaultValue);
        current = {
            value,
            draft: display(value),
            external,
            pending: undefined,
            resetVersion: node.props._formResetVersion,
        };
        state.numberInputs.set(id, current);
    } else {
        const reset = current.resetVersion !== node.props._formResetVersion;
        if (
            external !== undefined &&
            (reset ||
                !Object.is(external, current.external) ||
                (current.pending !== undefined && !Object.is(external, current.pending)))
        ) {
            if (reset || !Object.is(external, current.pending)) {
                current.value = external;
                current.draft = display(external);
            }
            current.pending = undefined;
        }
        current.external = external;
        current.resetVersion = node.props._formResetVersion;
    }
    const inputState: NumberInputState = current;
    node.setProps({
        value: current.draft,
        _numberValue: current.value,
        _numberInvalid: parseNumberDraft(current.draft) === undefined,
        _canvasInputId: id,
        _nativeText: core.inputBridge.nativeTextControls === true,
    });
    const bridgeProps = () => node.props as unknown as TextControlProps;
    const mounted = state.textControls.get(id);
    if (mounted) {
        mounted.layout = layout;
        core.inputBridge.update(id, bridgeProps(), layout);
        return;
    }
    const updateBridge = () => {
        const control = state.textControls.get(id);
        if (control) core.inputBridge.update(id, bridgeProps(), control.layout);
    };
    const apply = (value: number | null, draft: string, notify: boolean) => {
        const changedValue = !Object.is(value, inputState.value);
        inputState.value = value;
        inputState.draft = draft;
        node.setProps({
            value: draft,
            _numberValue: value,
            _numberInvalid: parseNumberDraft(draft) === undefined,
            _selectionActive: false,
        });
        if (notify && changedValue) {
            inputState.pending = value;
            const callback = node.props.onChange;
            if (typeof callback === 'function') callback(value);
        }
        updateBridge();
        changed();
    };
    const step = (direction: 1 | -1) => {
        if (node.props.disabled || node.props.readOnly) return;
        const value = stepNumber(
            inputState.value,
            typeof node.props.step === 'number' ? node.props.step : 1,
            direction,
            typeof node.props.min === 'number' ? node.props.min : undefined,
            typeof node.props.max === 'number' ? node.props.max : undefined,
        );
        apply(value, display(value), true);
    };
    const events: InputEvents = {
        input: (draft, cursor) => {
            if (node.props.disabled || node.props.readOnly) return;
            const parsed = parseNumberDraft(draft);
            node.setProps({ cursorPos: cursor });
            apply(parsed === undefined ? inputState.value : parsed, draft, parsed !== undefined);
        },
        selection: (cursor, end) =>
            node.setProps({
                cursorPos: cursor,
                _selectionActive: end !== undefined && end > cursor,
            }),
        focus: () => {
            node.setProps({ focused: true });
            popupFocusChange(core, state, node, true);
            const callback = node.props.onFocus;
            if (typeof callback === 'function') callback();
        },
        blur: () => {
            const parsed = parseNumberDraft(inputState.draft);
            const value = parsed === undefined ? inputState.value : parsed;
            const normalized =
                value === null
                    ? null
                    : clampNumber(
                          value,
                          typeof node.props.min === 'number' ? node.props.min : undefined,
                          typeof node.props.max === 'number' ? node.props.max : undefined,
                      );
            node.setProps({ focused: false });
            apply(normalized, display(normalized), true);
            popupFocusChange(core, state, node, false);
            const callback = node.props.onBlur;
            if (typeof callback === 'function') callback();
        },
        keyDown: (key) => step(key === 'ArrowUp' ? 1 : -1),
        nativeCaret: (enabled) => node.setProps({ _nativeCaret: enabled }),
        horizontalScroll: (scrollLeft) => node.setProps({ _scrollLeft: scrollLeft }),
        scroll: () => {},
    };
    const dispose = core.inputBridge.mount(id, bridgeProps(), layout, events);
    state.textControls.set(id, { node, dispose, layout, clear: () => {}, step });
}
