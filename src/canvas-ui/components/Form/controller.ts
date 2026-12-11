import type { UploadFileInfo } from '../Upload/upload';

type FormFile = File | UploadFileInfo;
export type FormValue<TFile extends FormFile = File> =
    | string
    | number
    | boolean
    | string[]
    | TFile[]
    | null;
export type FormValues<TFile extends FormFile = File> = Record<string, FormValue<TFile>>;

export interface FormController<TFile extends FormFile = File> {
    getValues(): FormValues<TFile>;
    getFieldValue(name: string): FormValue<TFile>;
    setFieldValue(name: string, value: FormValue<TFile>): void;
}

export interface FormBinding<TFile extends FormFile = File> extends FormController<TFile> {
    owner: object;
}

const controllers = new WeakMap<object, FormBinding<FormFile> | null>();

export function createFormController<TFile extends FormFile = File>(): FormController<TFile> {
    const binding = () => {
        const current = controllers.get(controller);
        if (!current) throw new Error('Form controller is not attached to a mounted Form.');
        return current as FormBinding<TFile>;
    };
    const controller: FormController<TFile> = {
        getValues: () => binding().getValues(),
        getFieldValue: (name) => binding().getFieldValue(name),
        setFieldValue: (name, value) => binding().setFieldValue(name, value),
    };
    controllers.set(controller, null);
    return controller;
}

export function bindFormController(
    controller: FormController<FormFile>,
    binding: FormBinding<FormFile>,
): void {
    if (!controllers.has(controller))
        throw new TypeError('Use createFormController() to create a Form controller.');
    const current = controllers.get(controller);
    if (current && current.owner !== binding.owner)
        throw new Error('A Form controller can only be attached to one Form.');
    controllers.set(controller, binding);
}

export function unbindFormController(controller: FormController<FormFile>, owner: object): void {
    if (controllers.get(controller)?.owner === owner) controllers.set(controller, null);
}
