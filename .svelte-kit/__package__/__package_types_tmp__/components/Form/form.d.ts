import type { TransformProps } from '../../types';
export type FormValue = string | number | boolean | string[] | File[];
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
export declare function createFormController(): FormController;
export declare function bindFormController(controller: FormController, binding: FormBinding): void;
export declare function unbindFormController(controller: FormController, owner: object): void;
export interface FormRule {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    pattern?: RegExp;
    validator?: (value: FormValue, values: Readonly<FormValues>) => string | undefined | Promise<string | undefined>;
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
export declare const Form: import("../shared").MarkedComponent<FormProps>;
export declare const FormItem: import("../shared").MarkedComponent<FormItemProps>;
