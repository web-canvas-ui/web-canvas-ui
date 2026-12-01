import type { TransformProps } from '../../types';
import { createComponent } from '../shared';

export type FormValue = string | number | boolean | string[] | File[] | null;
export type FormValues = Record<string, FormValue>;
export type FormErrors = Record<string, string>;

export interface FormController {
    getValues(): FormValues;
    getFieldValue(name: string): FormValue;
    setFieldValue(name: string, value: FormValue): void;
}

export interface FormBinding extends FormController {
    owner: object;
}

const controllers = new WeakMap<FormController, FormBinding | null>();

export function createFormController(): FormController {
    const binding = () => {
        const current = controllers.get(controller);
        if (!current) throw new Error('Form controller is not attached to a mounted Form.');
        return current;
    };
    const controller: FormController = {
        getValues: () => binding().getValues(),
        getFieldValue: (name) => binding().getFieldValue(name),
        setFieldValue: (name, value) => binding().setFieldValue(name, value),
    };
    controllers.set(controller, null);
    return controller;
}

export function bindFormController(controller: FormController, binding: FormBinding): void {
    if (!controllers.has(controller))
        throw new TypeError('Use createFormController() to create a Form controller.');
    const current = controllers.get(controller);
    if (current && current.owner !== binding.owner)
        throw new Error('A Form controller can only be attached to one Form.');
    controllers.set(controller, binding);
}

export function unbindFormController(controller: FormController, owner: object): void {
    if (controllers.get(controller)?.owner === owner) controllers.set(controller, null);
}

export interface FormRule {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    pattern?: RegExp;
    validator?: (
        value: FormValue,
        values: Readonly<FormValues>,
    ) => string | undefined | Promise<string | undefined>;
    message?: string;
}

export interface FormProps extends TransformProps {
    children?: unknown;
    initialValues?: FormValues;
    controller?: FormController;
    onSubmit?: (values: FormValues, errors?: FormErrors) => void;
    onInvalid?: (errors: FormErrors, values: FormValues) => void;
    onValuesChange?: (values: FormValues) => void;
    onReset?: () => void;
}

export interface FormControlProps {
    formItemControl?: boolean;
}

export interface FormItemProps extends TransformProps {
    children?: unknown;
    name: string;
    rules?: FormRule[];
    errorY?: number;
    errorColor?: string;
    errorFontSize?: number;
}

export const Form = createComponent<FormProps>('form');
export const FormItem = createComponent<FormItemProps>('formItem');
