import type { TransformProps } from '../../types';
import { createComponent } from '../shared';
import type { FormController, FormValue, FormValues } from './controller';
import type { UploadFileInfo } from '../Upload/upload';
export type FormErrors = Record<string, string>;

export interface FormRule<TFile extends File | UploadFileInfo = File> {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    pattern?: RegExp;
    validator?: (
        value: FormValue<TFile>,
        values: Readonly<FormValues<TFile>>,
    ) => string | undefined | Promise<string | undefined>;
    message?: string;
}

export interface FormProps<TFile extends File | UploadFileInfo = File> extends TransformProps {
    children?: unknown;
    initialValues?: FormValues<TFile>;
    controller?: FormController<TFile>;
    onSubmit?: (values: FormValues<TFile>, errors?: FormErrors) => void;
    onInvalid?: (errors: FormErrors, values: FormValues<TFile>) => void;
    onValuesChange?: (values: FormValues<TFile>) => void;
    onReset?: () => void;
}

export interface FormControlProps {
    formItemControl?: boolean;
}

export interface FormItemProps<TFile extends File | UploadFileInfo = File> extends TransformProps {
    children?: unknown;
    name: string;
    rules?: FormRule<TFile>[];
    errorY?: number;
    errorColor?: string;
    errorFontSize?: number;
}

export const Form = createComponent<FormProps>('form');
export const FormItem = createComponent<FormItemProps>('formItem');
