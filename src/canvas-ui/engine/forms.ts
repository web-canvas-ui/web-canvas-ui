import type {
    FormController,
    FormErrors,
    FormProps,
    FormRule,
    FormValue,
    FormValues,
} from '../components/Form';
import {
    bindFormController,
    unbindFormController,
    type FormBinding,
} from '../components/Form/form';
import type { ComponentKind, VNode } from '../types';
import type { EngineCore, EngineState } from './state';
import { choiceGroupSize } from '../components/ChoiceGroup';
import { componentHeight } from '../components/size';
import { uploadHeight } from '../components/Upload';
import { textInputHeight } from '../components/Input';

interface Field {
    name: string;
    rules: FormRule[];
    initial: FormValue;
    kind: ComponentKind;
}

export interface FormState {
    values: FormValues;
    errors: FormErrors;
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
    'textarea',
    'datePicker',
    'radio',
    'checkbox',
    'dropdown',
    'slider',
    'switch',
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

function isFormValue(value: unknown): value is FormValue {
    return (
        typeof value === 'string' ||
        typeof value === 'boolean' ||
        (typeof value === 'number' && Number.isFinite(value)) ||
        (Array.isArray(value) &&
            (value.every((item) => typeof item === 'string') ||
                (typeof File !== 'undefined' && value.every((item) => item instanceof File))))
    );
}

function empty(value: FormValue): boolean {
    return typeof value === 'string'
        ? value.trim().length === 0
        : value === false || (Array.isArray(value) && !value.length);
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

function validate(fields: Field[], values: FormValues): FormErrors | Promise<FormErrors> {
    const errors: FormErrors = {};
    const pending: Promise<void>[] = [];
    const assign = (field: Field, error: string | undefined) => {
        if (error)
            Object.defineProperty(errors, field.name, {
                value: error,
                enumerable: true,
                configurable: true,
            });
    };
    for (const field of fields) {
        const error = validateFormField(values[field.name], field.rules, values);
        if (error instanceof Promise)
            pending.push(
                error.then(
                    (result) => assign(field, result),
                    (reason: unknown) => assign(field, validationFailure(reason)),
                ),
            );
        else assign(field, error);
    }
    return pending.length ? Promise.all(pending).then(() => errors) : errors;
}

function defaultValue(control: VNode): FormValue {
    const props = control.props;
    const value =
        control.type === 'switch'
            ? (props.checked ?? props.defaultChecked)
            : (props.value ?? props.defaultValue);
    if (value !== undefined) {
        if (!isFormValue(value))
            throw new TypeError(`Invalid initial value for <${control.type}> in <FormItem>.`);
        return copyValue(value);
    }
    if (control.type === 'checkbox' || control.type === 'upload') return [];
    if (control.type === 'switch') return false;
    if (control.type === 'slider') return typeof props.min === 'number' ? props.min : 0;
    return '';
}

function validFieldValue(kind: ComponentKind, value: FormValue): boolean {
    if (kind === 'checkbox')
        return Array.isArray(value) && value.every((item) => typeof item === 'string');
    if (kind === 'upload')
        return (
            Array.isArray(value) &&
            (value.length === 0 ||
                (typeof File !== 'undefined' && value.every((item) => item instanceof File)))
        );
    if (kind === 'switch') return typeof value === 'boolean';
    if (kind === 'slider') return typeof value === 'number';
    return typeof value === 'string';
}

export function prepareForm(
    core: EngineCore,
    state: EngineState,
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
    const alive = (revision: number) =>
        state.forms.get(path) === current && current.revision === revision;
    const applyValidation = (
        result: FormErrors | Promise<FormErrors>,
        revision: number,
        done: (errors: FormErrors) => void,
    ) => {
        if (result instanceof Promise)
            void result.then((errors) => {
                if (alive(revision)) done(errors);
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
            applyValidation(validate(fields, copyValues(current.values)), revision, (errors) => {
                current.errors = errors;
                core.refreshVirtualGrids();
            });
        }
        core.refreshVirtualGrids();
        if (typeof change === 'function') change(value);
        props.onValuesChange?.(copyValues(current.values));
    };

    function transform(node: VNode): VNode {
        if (node.type === 'form') throw new Error('Nested <Form> components are not supported.');
        if (node.type === 'formItem') {
            const name = node.props.name;
            if (typeof name !== 'string' || !name) throw new Error('<FormItem> requires a name.');
            if (names.has(name)) throw new Error(`Duplicate <FormItem> name: ${name}`);
            names.add(name);
            const controls = node.children.filter((child) => fieldKinds.has(child.type));
            if (controls.length !== 1 || node.children.length !== 1) {
                throw new Error(
                    `<FormItem name="${name}"> requires exactly one direct form control.`,
                );
            }
            const control = controls[0];
            const initial =
                props.initialValues && Object.hasOwn(props.initialValues, name)
                    ? props.initialValues[name]
                    : defaultValue(control);
            if (!isFormValue(initial) || !validFieldValue(control.type, initial))
                throw new TypeError(`Invalid initial value for form field "${name}".`);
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
                        (errors) => {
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
                    [control.type === 'switch' ? 'checked' : 'value']: copyValue(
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
            const error: VNode = {
                type: 'text',
                key: '$form-error',
                props: {
                    y:
                        typeof node.props.errorY === 'number'
                            ? node.props.errorY
                            : (control.type === 'upload'
                                  ? uploadHeight({ ...control.props, value: current.values[name] })
                                  : control.type === 'input' || control.type === 'textarea'
                                    ? textInputHeight(control.props, control.type === 'textarea')
                                    : control.type === 'radio' || control.type === 'checkbox'
                                      ? choiceGroupSize(control.props).height
                                      : componentHeight(
                                            control.props,
                                            control.type === 'switch'
                                                ? 24
                                                : control.type === 'slider'
                                                  ? 32
                                                  : 36,
                                        )) + 4,
                    text: Object.hasOwn(current.errors, name) ? current.errors[name] : '',
                    color: node.props.errorColor,
                    _formErrorText: true,
                    fontSize: node.props.errorFontSize ?? 12,
                },
                children: [],
            };
            return {
                ...node,
                props: { ...node.props, _formItemManaged: true },
                children: [bound, error],
            };
        }
        if (
            node.type === 'button' &&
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
                            applyValidation(validate(fields, values), revision, (errors) => {
                                if (current.submission !== submission) return;
                                current.errors = errors;
                                core.refreshVirtualGrids();
                                if (Object.keys(errors).length)
                                    props.onInvalid?.({ ...errors }, values);
                                else props.onSubmit?.(values);
                            });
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
    for (const name of Object.keys(current.values)) {
        if (!names.has(name)) {
            current.revision++;
            delete current.values[name];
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
