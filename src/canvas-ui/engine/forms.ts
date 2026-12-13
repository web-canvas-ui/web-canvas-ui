import type {
    FormErrors,
    FormProps as SharedFormProps,
    FormRule as SharedFormRule,
} from '../components/Form';
import type {
    FormController as SharedFormController,
    FormValue as SharedFormValue,
    FormValues as SharedFormValues,
} from '../components/Form/controller';
import type { UploadFileInfo } from '../components/Upload/upload';
import {
    bindFormController,
    unbindFormController,
    type FormBinding as SharedFormBinding,
} from '../components/Form/controller';
import type { ComponentKind, VNode } from '../types';
import { IDENTITY_TRANSFORM } from '../types';
import type { EngineCore, EngineState } from './state';
import { SceneNode } from '../scene';
import { isSliderKind, isSwitchKind, isCheckboxKind } from '../components/shared';
import { controlSize } from './nodes';
import { multiplyTransform } from './transform';
import { skipNodeForNullishProp, skipNullishNode } from './nullish-props';

type FormFile = File | UploadFileInfo;
type FormProps = SharedFormProps<FormFile>;
type FormRule = SharedFormRule<FormFile>;
type FormController = SharedFormController<FormFile>;
type FormValue = SharedFormValue<FormFile>;
type FormValues = SharedFormValues<FormFile>;
type FormBinding = SharedFormBinding<FormFile>;

interface Field {
    name: string;
    rules: FormRule[];
    initial: FormValue;
    kind: ComponentKind;
}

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

export function disposeForm(form: FormState): void {
    if (form.attachedController) unbindFormController(form.attachedController, form);
    form.attachedController = undefined;
}

export function attachForm(form: FormState): void {
    if (form.controller !== undefined && form.binding) {
        bindFormController(form.controller, form.binding);
        form.attachedController = form.controller;
    }
}

const fieldKinds = new Set<ComponentKind>([
    'input',
    'glassInput',
    'inputNumber',
    'textarea',
    'datePicker',
    'radio',
    'glassRadio',
    'glassTabs',
    'checkbox',
    'glassCheckbox',
    'dropdown',
    'slider',
    'glassSlider',
    'switch',
    'glassSwitch',
    'upload',
]);

function copyValue(value: FormValue): FormValue {
    return Array.isArray(value) ? value.slice() : value;
}

function copyValues(values: FormValues): FormValues {
    return Object.fromEntries(
        Object.entries(values).map(([name, value]) => [name, copyValue(value)]),
    );
}

function isFormFile(value: unknown): value is FormFile {
    if (typeof File !== 'undefined' && value instanceof File) return true;
    if (!value || typeof value !== 'object') return false;
    const file = value as Partial<UploadFileInfo>;
    return (
        typeof file.name === 'string' &&
        typeof file.path === 'string' &&
        typeof file.size === 'number' &&
        typeof file.type === 'string'
    );
}

function isFormValue(value: unknown): value is FormValue {
    return (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'boolean' ||
        (typeof value === 'number' && Number.isFinite(value)) ||
        (Array.isArray(value) &&
            (value.every((item) => typeof item === 'string') ||
                value.every(isFormFile)))
    );
}

function empty(value: FormValue): boolean {
    return (
        value === null ||
        (typeof value === 'string'
            ? value.trim().length === 0
            : value === false || (Array.isArray(value) && !value.length))
    );
}

export function validateFormField(
    value: FormValue,
    rules: FormRule[],
    values: Readonly<FormValues>,
): string | undefined | Promise<string | undefined> {
    const visit = (index: number): string | undefined | Promise<string | undefined> => {
        if (index >= rules.length) return undefined;
        const rule = rules[index];
        const missing = empty(value);
        if (rule.required && missing) return rule.message ?? 'This field is required.';
        if (
            !missing &&
            rule.minLength !== undefined &&
            (typeof value === 'string' || Array.isArray(value)) &&
            value.length < rule.minLength
        )
            return rule.message ?? `Minimum length is ${rule.minLength}.`;
        if (
            !missing &&
            rule.maxLength !== undefined &&
            (typeof value === 'string' || Array.isArray(value)) &&
            value.length > rule.maxLength
        )
            return rule.message ?? `Maximum length is ${rule.maxLength}.`;
        if (!missing && rule.pattern && typeof value === 'string') {
            const lastIndex = rule.pattern.lastIndex;
            rule.pattern.lastIndex = 0;
            const matches = rule.pattern.test(value);
            rule.pattern.lastIndex = lastIndex;
            if (!matches) return rule.message ?? 'Invalid format.';
        }
        const result = rule.validator?.(value, values);
        const finish = (error: string | undefined) => {
            if (error !== undefined && typeof error !== 'string')
                throw new TypeError('Form validators must return a string or undefined.');
            return error ? (rule.message ?? error) : visit(index + 1);
        };
        return result instanceof Promise ? result.then(finish) : finish(result);
    };
    return visit(0);
}

function validationFailure(reason: unknown): string {
    return `Validation failed: ${reason instanceof Error ? reason.message : String(reason)}`;
}

interface ValidationResult {
    errors: FormErrors;
    exceptionalErrors: FormErrors;
}

function validate(
    fields: Field[],
    values: FormValues,
    configurationErrors: FormErrors = {},
): ValidationResult | Promise<ValidationResult> {
    const errors: FormErrors = { ...configurationErrors };
    const exceptionalErrors: FormErrors = { ...configurationErrors };
    const pending: Promise<void>[] = [];
    const assign = (field: Field, error: string | undefined, exceptional = false) => {
        if (error)
            Object.defineProperty(errors, field.name, {
                value: error,
                enumerable: true,
                configurable: true,
            });
        if (error && exceptional)
            Object.defineProperty(exceptionalErrors, field.name, {
                value: error,
                enumerable: true,
                configurable: true,
            });
    };
    for (const field of fields) {
        let error: string | undefined | Promise<string | undefined>;
        try {
            error = validateFormField(values[field.name], field.rules, values);
        } catch (reason) {
            assign(field, validationFailure(reason), true);
            continue;
        }
        if (error instanceof Promise)
            pending.push(
                error.then(
                    (result) => assign(field, result),
                    (reason: unknown) => assign(field, validationFailure(reason), true),
                ),
            );
        else assign(field, error);
    }
    const result = { errors, exceptionalErrors };
    return pending.length ? Promise.all(pending).then(() => result) : result;
}

function defaultValue(control: VNode): FormValue {
    const props = control.props;
    if (control.type === 'inputNumber') {
        const value = props.value !== undefined ? props.value : props.defaultValue;
        if (value === undefined || value === null) return null;
        if (typeof value !== 'number' || !Number.isFinite(value))
            throw new TypeError('Invalid initial value for <inputNumber> in <FormItem>.');
        return value;
    }
    const value = isSwitchKind(control.type)
        ? (props.checked ?? props.defaultChecked)
        : (props.value ?? props.defaultValue);
    if (value !== undefined) {
        if (!isFormValue(value))
            throw new TypeError(`Invalid initial value for <${control.type}> in <FormItem>.`);
        return copyValue(value);
    }
    if (isCheckboxKind(control.type) || control.type === 'upload') return [];
    if (isSwitchKind(control.type)) return false;
    if (isSliderKind(control.type)) return typeof props.min === 'number' ? props.min : 0;
    return '';
}

function validFieldValue(kind: ComponentKind, value: FormValue): boolean {
    if (kind === 'inputNumber') return value === null || typeof value === 'number';
    if (isCheckboxKind(kind))
        return Array.isArray(value) && value.every((item) => typeof item === 'string');
    if (kind === 'upload')
        return (
            Array.isArray(value) &&
            value.every(isFormFile)
        );
    if (isSwitchKind(kind)) return typeof value === 'boolean';
    if (isSliderKind(kind)) return typeof value === 'number';
    return typeof value === 'string';
}

function formErrorNode(item: VNode, controls: VNode[], message: string, value?: FormValue): VNode {
    const bottom = Math.max(
        ...controls.map((control) => {
            const props =
                control.type === 'upload' && value !== undefined
                    ? { ...control.props, value }
                    : control.props;
            const { width, height } = controlSize(new SceneNode(control.type, props));
            const [, b, , d, , y] = multiplyTransform(IDENTITY_TRANSFORM, props);
            return y + Math.max(0, b * width) + Math.max(0, d * height);
        }),
    );
    return {
        type: 'text',
        key: '$form-error',
        props: {
            y: typeof item.props.errorY === 'number' ? item.props.errorY : bottom + 4,
            text: message,
            color: item.props.errorColor,
            _formErrorText: true,
            fontSize: item.props.errorFontSize ?? 12,
        },
        children: [],
    };
}

export function prepareForm(
    core: Pick<EngineCore, 'refreshVirtualGrids'>,
    state: Pick<EngineState, 'forms' | 'activeFormKeys'>,
    vnode: VNode,
    path: string,
): VNode[] {
    state.activeFormKeys.add(path);
    const props = vnode.props as unknown as FormProps;
    let form = state.forms.get(path);
    if (!form) {
        form = {
            values: {},
            errors: {},
            configurationErrors: {},
            attempted: false,
            revision: 0,
            submission: 0,
            resetVersion: 0,
            validationEpoch: 0,
            fieldValidations: new Map(),
        };
        state.forms.set(path, form);
    }
    const current = form;
    const fields: Field[] = [];
    const names = new Set<string>();
    const fieldNames = new Set<string>();
    const configurationErrors: FormErrors = {};
    const alive = (revision: number) =>
        state.forms.get(path) === current && current.revision === revision;
    const applyValidation = (
        result: ValidationResult | Promise<ValidationResult>,
        revision: number,
        done: (result: ValidationResult) => void,
    ) => {
        if (result instanceof Promise)
            void result.then((validation) => {
                if (alive(revision)) done(validation);
            });
        else if (alive(revision)) done(result);
    };
    const updateField = (name: string, kind: ComponentKind, value: unknown, change?: unknown) => {
        if (!isFormValue(value) || !validFieldValue(kind, value))
            throw new TypeError(`Invalid value for form field "${name}".`);
        current.values[name] = copyValue(value);
        const revision = ++current.revision;
        if (current.attempted) {
            current.validationEpoch++;
            applyValidation(
                validate(fields, copyValues(current.values), configurationErrors),
                revision,
                ({ errors }) => {
                    current.errors = errors;
                    core.refreshVirtualGrids();
                },
            );
        }
        core.refreshVirtualGrids();
        if (typeof change === 'function') change(value);
        props.onValuesChange?.(copyValues(current.values));
    };

    function transform(inputNode: VNode): VNode {
        const node = inputNode.type === 'formItem' ? skipNullishNode(inputNode) : inputNode;
        if (node.type === 'form') throw new Error('Nested <Form> components are not supported.');
        if (node.type === 'formItem') {
            const name = node.props.name;
            if (typeof name !== 'string' || !name) throw new Error('<FormItem> requires a name.');
            if (names.has(name)) throw new Error(`Duplicate <FormItem> name: ${name}`);
            names.add(name);
            for (const child of node.children) {
                if (
                    child.props.formItemControl !== undefined &&
                    (typeof child.props.formItemControl !== 'boolean' ||
                        !fieldKinds.has(child.type))
                ) {
                    throw new TypeError(
                        `<FormItem name="${name}"> formItemControl must be a boolean on a direct form control.`,
                    );
                }
            }
            const formControls = node.children.filter((child) => fieldKinds.has(child.type));
            for (const control of formControls) {
                const checked = skipNullishNode(control);
                if (checked !== control) {
                    names.delete(name);
                    return { ...checked, key: node.key };
                }
            }
            const controls = formControls.filter((child) => child.props.formItemControl !== false);
            const marked = controls.filter((child) => child.props.formItemControl === true);
            if (marked.length > 1) {
                const message = 'Only one control can be marked as formItemControl.';
                Object.defineProperty(configurationErrors, name, {
                    value: message,
                    enumerable: true,
                    configurable: true,
                });
                return {
                    ...node,
                    props: { ...node.props, _formItemManaged: true },
                    children: [
                        ...node.children.map(transform),
                        formErrorNode(node, marked, message),
                    ],
                };
            }
            if (marked.length === 0 && controls.length !== 1 && formControls.length > 1) {
                return {
                    ...node,
                    props: { ...node.props, _formItemManaged: true },
                    children: node.children.map(transform),
                };
            }
            if (marked.length === 0 && controls.length !== 1) {
                throw new Error(
                    `<FormItem name="${name}"> requires one direct form control; set formItemControl on exactly one when there are multiple controls.`,
                );
            }
            const control = marked[0] ?? controls[0];
            const fromForm = Boolean(
                props.initialValues && Object.hasOwn(props.initialValues, name),
            );
            const controlProperty = isSwitchKind(control.type) ? 'checked' : 'value';
            const defaultProperty = isSwitchKind(control.type) ? 'defaultChecked' : 'defaultValue';
            const rawInitial: unknown = fromForm
                ? props.initialValues?.[name]
                : (control.props[controlProperty] ?? control.props[defaultProperty]);
            if (Array.isArray(rawInitial)) {
                for (const [index, value] of rawInitial.entries()) {
                    if (value !== null && value !== undefined) continue;
                    names.delete(name);
                    const property = fromForm
                        ? `initialValues.${name}[${index}]`
                        : `${control.props[controlProperty] != null ? controlProperty : defaultProperty}[${index}]`;
                    return skipNodeForNullishProp(
                        node,
                        fromForm ? 'form' : control.type,
                        property,
                        value,
                    );
                }
            }
            const initial = fromForm ? props.initialValues?.[name] : defaultValue(control);
            if (!isFormValue(initial) || !validFieldValue(control.type, initial)) {
                if (initial === null || initial === undefined) {
                    names.delete(name);
                    return skipNodeForNullishProp(node, 'form', `initialValues.${name}`, initial);
                }
                throw new TypeError(`Invalid initial value for form field "${name}".`);
            }
            fieldNames.add(name);
            const rules = node.props.rules;
            if (rules !== undefined && !Array.isArray(rules))
                throw new TypeError('FormItem rules must be an array.');
            fields.push({
                name,
                kind: control.type,
                initial: copyValue(initial),
                rules: (rules ?? []) as FormRule[],
            });
            if (
                !Object.hasOwn(current.values, name) ||
                !validFieldValue(control.type, current.values[name])
            ) {
                current.revision++;
                Object.defineProperty(current.values, name, {
                    value: copyValue(initial),
                    writable: true,
                    enumerable: true,
                    configurable: true,
                });
                delete current.errors[name];
            }
            const change = control.props.onChange;
            const onChange = (value: unknown) => updateField(name, control.type, value, change);
            const blur = control.props.onBlur;
            const onBlur = () => {
                const revision = current.revision;
                const epoch = current.validationEpoch;
                const sequence = (current.fieldValidations.get(name) ?? 0) + 1;
                current.fieldValidations.set(name, sequence);
                const field = fields.find((item) => item.name === name);
                if (field)
                    applyValidation(
                        validate([field], copyValues(current.values)),
                        revision,
                        ({ errors }) => {
                            if (
                                current.validationEpoch !== epoch ||
                                current.fieldValidations.get(name) !== sequence
                            )
                                return;
                            if (Object.hasOwn(errors, name))
                                Object.defineProperty(current.errors, name, {
                                    value: errors[name],
                                    writable: true,
                                    enumerable: true,
                                    configurable: true,
                                });
                            else delete current.errors[name];
                            core.refreshVirtualGrids();
                        },
                    );
                if (typeof blur === 'function') blur();
            };
            const bound: VNode = {
                ...control,
                props: {
                    ...control.props,
                    [isSwitchKind(control.type) ? 'checked' : 'value']: copyValue(
                        current.values[name],
                    ),
                    _formError: Object.hasOwn(current.errors, name)
                        ? current.errors[name]
                        : undefined,
                    _formResetVersion: current.resetVersion,
                    onChange,
                    onBlur,
                    _formBlur: onBlur,
                },
            };
            const error = formErrorNode(
                node,
                [control],
                Object.hasOwn(current.errors, name) ? current.errors[name] : '',
                current.values[name],
            );
            return {
                ...node,
                props: { ...node.props, _formItemManaged: true },
                children: [
                    ...node.children.map((child) => (child === control ? bound : transform(child))),
                    error,
                ],
            };
        }
        if (
            isButtonKind(node.type) &&
            (node.props.formAction === 'submit' || node.props.formAction === 'reset')
        ) {
            const click = node.props.onClick;
            return {
                ...node,
                props: {
                    ...node.props,
                    onClick: () => {
                        if (node.props.formAction === 'reset') {
                            current.values = Object.fromEntries(
                                fields.map((field) => [field.name, copyValue(field.initial)]),
                            );
                            current.errors = {};
                            current.attempted = false;
                            current.revision++;
                            current.submission++;
                            current.resetVersion++;
                            current.validationEpoch++;
                            current.fieldValidations.clear();
                            core.refreshVirtualGrids();
                            props.onReset?.();
                        } else {
                            current.attempted = true;
                            current.validationEpoch++;
                            const values = copyValues(current.values);
                            const revision = current.revision;
                            const submission = ++current.submission;
                            applyValidation(
                                validate(fields, values, configurationErrors),
                                revision,
                                ({ errors, exceptionalErrors }) => {
                                    if (current.submission !== submission) return;
                                    current.errors = errors;
                                    core.refreshVirtualGrids();
                                    if (Object.keys(exceptionalErrors).length) {
                                        props.onInvalid?.({ ...exceptionalErrors }, values);
                                    } else if (Object.keys(errors).length) {
                                        props.onSubmit?.(values, { ...errors });
                                    } else {
                                        props.onSubmit?.(values);
                                    }
                                },
                            );
                        }
                        if (typeof click === 'function') click();
                    },
                },
            };
        }
        const children = node.children.map(transform);
        return {
            ...node,
            props:
                node.type === 'grid' && node.props.virtual === true
                    ? { ...node.props, _gridCacheToken: children }
                    : node.props,
            children,
        };
    }
    const children = vnode.children.map(transform);
    if (
        Object.keys(current.configurationErrors).length !==
            Object.keys(configurationErrors).length ||
        Object.keys(configurationErrors).some(
            (name) =>
                !Object.hasOwn(current.configurationErrors, name) ||
                current.configurationErrors[name] !== configurationErrors[name],
        )
    ) {
        current.configurationErrors = configurationErrors;
        current.revision++;
        current.validationEpoch++;
    }
    for (const name of Object.keys(current.values)) {
        if (!fieldNames.has(name)) {
            current.revision++;
            delete current.values[name];
            delete current.errors[name];
        }
        for (const name of Object.keys(current.errors)) {
            if (!fieldNames.has(name) && !Object.hasOwn(configurationErrors, name))
                delete current.errors[name];
        }
    }
    current.controller = props.controller;
    current.binding =
        current.controller !== undefined
            ? {
                  owner: current,
                  getValues: () => copyValues(current.values),
                  getFieldValue: (name) => {
                      if (!Object.hasOwn(current.values, name))
                          throw new Error(`Unknown form field "${name}".`);
                      return copyValue(current.values[name]);
                  },
                  setFieldValue: (name, value) => {
                      const field = fields.find((item) => item.name === name);
                      if (!field) throw new Error(`Unknown form field "${name}".`);
                      updateField(name, field.kind, value);
                  },
              }
            : undefined;
    return children;
}
import { isButtonKind } from '../components/shared';
