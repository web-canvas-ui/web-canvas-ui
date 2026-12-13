import { clampNumber, parseNumberDraft, stepNumber } from '../components/InputNumber/logic';

export interface NativeNumberState {
    value: number | null;
    draft: string;
}

export function nativeNumberState(value: number | null): NativeNumberState {
    return { value, draft: value === null ? '' : String(value) };
}

export function editNativeNumber(state: NativeNumberState, draft: string): NativeNumberState {
    const parsed = parseNumberDraft(draft);
    return { value: parsed === undefined ? state.value : parsed, draft };
}

export function normalizeNativeNumber(
    state: NativeNumberState,
    min?: number,
    max?: number,
): NativeNumberState {
    const parsed = parseNumberDraft(state.draft);
    const value = parsed === undefined ? state.value : parsed;
    return nativeNumberState(value === null ? null : clampNumber(value, min, max));
}

export function stepNativeNumber(
    state: NativeNumberState,
    step: number,
    direction: 1 | -1,
    min?: number,
    max?: number,
): NativeNumberState {
    return nativeNumberState(stepNumber(state.value, step, direction, min, max));
}
