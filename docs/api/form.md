---
layout: default
title: 'Form and FormItem'
---

{% raw %}
# `<Form>` and `<FormItem>`

`Form` manages field values, validation, and submission. Each `FormItem` needs a unique `name` and exactly one direct `Input`, `Textarea`, `DatePicker`, `Radio`, `Checkbox`, `Dropdown`, `Slider`, `Switch`, or `Upload`. Child positions are relative to the item; nested forms are not supported.

```tsx
<Form
    initialValues={{ email: '', role: 'Individual' }}
    onSubmit={(values) => console.log(values)}
    onInvalid={(errors) => console.log(errors)}
>
    <FormItem
        x={20}
        y={20}
        name="email"
        rules={[
            { required: true, message: 'Enter an email' },
            { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' },
        ]}
    >
        <Input placeholder="Email" />
    </FormItem>
    <FormItem x={20} y={90} name="role">
        <Radio options={['Individual', 'Team']} />
    </FormItem>
    <Button x={20} y={140} text="Submit" formAction="submit" />
    <Button x={160} y={140} text="Reset" formAction="reset" />
</Form>
```

`Form` and `FormItem` also support [Common Props](#common-props).

**Form props**

| Prop             | Type                                               | Required | Description                                                                 |
| ---------------- | -------------------------------------------------- | -------- | --------------------------------------------------------------------------- |
| `children`       | Child components                                   | No       | Form items, buttons, and layout components.                                 |
| `initialValues`  | `FormValues`                                       | No       | Initial values by field name; takes precedence over control initial values. |
| `controller`     | `FormController`                                   | No       | Created by `createFormController()` to read or set fields.                  |
| `onSubmit`       | `(values: FormValues) => void`                     | No       | Called when submission passes validation.                                   |
| `onInvalid`      | `(errors: FormErrors, values: FormValues) => void` | No       | Called when submission fails validation.                                    |
| `onValuesChange` | `(values: FormValues) => void`                     | No       | Called with all current field values when a field changes.                  |
| `onReset`        | `() => void`                                       | No       | Called after a reset.                                                       |

**FormItem props**

| Prop            | Type            | Required | Default            | Description                                                                          |
| --------------- | --------------- | -------- | ------------------ | ------------------------------------------------------------------------------------ |
| `children`      | Child component | Yes      | —                  | Must contain exactly one direct supported form control.                              |
| `name`          | `string`        | Yes      | —                  | Nonempty field name, unique within the form.                                         |
| `rules`         | `FormRule[]`    | No       | `[]`               | Validation rules evaluated in order.                                                 |
| `errorY`        | `number`        | No       | control height + 4 | Error text's vertical position relative to the item; its horizontal position is `0`. |
| `errorColor`    | `string`        | No       | `'#d93025'`        | Error text color.                                                                    |
| `errorFontSize` | `number`        | No       | `12`               | Error text font size.                                                                |

**FormRule properties**

| Property    | Type                                                                                                      | Description                                                                                                        |
| ----------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `required`  | `boolean`                                                                                                 | When `true`, whitespace-only strings, empty arrays, and `false` fail validation; `0` is not empty.                 |
| `minLength` | `number`                                                                                                  | Minimum length for nonempty strings or arrays.                                                                     |
| `maxLength` | `number`                                                                                                  | Maximum length for nonempty strings or arrays.                                                                     |
| `pattern`   | `RegExp`                                                                                                  | Pattern that a nonempty string must match.                                                                         |
| `validator` | `(value: FormValue, values: Readonly<FormValues>) => string \| undefined \| Promise<string \| undefined>` | Synchronous or asynchronous validation; return an error string to fail, or `undefined` or an empty string to pass. |
| `message`   | `string`                                                                                                  | Overrides the rule's default or custom validation error message.                                                   |

- `initialValues` supplies initial field values; otherwise the control's `value` / `defaultValue` (or `checked` / `defaultChecked` for Switch) or its default is used. Form owns these values, but the control's original `onChange` still fires.
- Rules run in order; validators may return a Promise, and rejections appear as `Validation failed: ...`. Required treats whitespace-only strings, empty arrays and `false` as empty. Length applies to strings and arrays; patterns apply to strings.
- `onValuesChange(values)` fires for field edits. A reset button restores the current `initialValues` / control defaults, clears errors and calls `onReset()`. Removed fields are omitted from submission. If a callback has an error, use the button's `formAction` instead of submitting manually.
- Angular uses `<canvas-form>` and `<canvas-form-item>` with `(formSubmit)`, `(formInvalid)`, `(valuesChange)`, and `(formReset)` events.

Create a controller with `createFormController()` from the framework entry point and pass it as `controller`. Once mounted, use `controller.getValues()`, `controller.getFieldValue('email')`, or `controller.setFieldValue('email', 'a@example.com')`. Setting a field fires `onValuesChange` and revalidates after a submit, but does not fire the control's `onChange`; arrays returned by the getters are copies. Unknown fields, invalid types, use while unmounted, and sharing a controller between mounted forms throw errors. Angular uses `[controller]`.
{% endraw %}
