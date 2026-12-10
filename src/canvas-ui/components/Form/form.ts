import type { TransformProps } from '../../types';
import { createComponent } from '../shared';
import type { FormController, FormValue, FormValues } from './controller';
export type FormErrors = Record<string, string>;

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
