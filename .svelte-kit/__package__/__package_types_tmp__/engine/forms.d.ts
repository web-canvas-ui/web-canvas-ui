import type { FormController, FormErrors, FormRule, FormValue, FormValues } from '../components/Form';
import { type FormBinding } from '../components/Form/form';
import type { VNode } from '../types';
import type { EngineCore, EngineState } from './state';
export interface FormState {
    values: FormValues;
    errors: FormErrors;
    configurationErrors: FormErrors;
    attempted: boolean;
    revision: number;
    submission: number;
    resetVersion: number;
    validationEpoch: number;
    fieldValidations: Map<string, number>;
    controller?: FormController;
    attachedController?: FormController;
    binding?: FormBinding;
}
export declare function disposeForm(form: FormState): void;
export declare function attachForm(form: FormState): void;
export declare function validateFormField(value: FormValue, rules: FormRule[], values: Readonly<FormValues>): string | undefined | Promise<string | undefined>;
export declare function prepareForm(core: EngineCore, state: EngineState, vnode: VNode, path: string): VNode[];
