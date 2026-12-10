---
layout: default
title: 'Form and FormItem'
---

{% raw %}
# `<Form>` and `<FormItem>`

`Form` manages field values, validation, and submission. Each `FormItem` needs a unique `name` and can manage a direct `Input`, `Textarea`, `DatePicker`, `Radio`, `Checkbox`, `Dropdown`, `Slider`, `Switch`, or `Upload`. It may also contain explanatory content and independently controlled inputs. Child positions are relative to the item; nested forms are not supported.

When there is one eligible direct control, it is selected automatically, even if the item has other children:

```tsx
<FormItem name="email">
    <Text text="Email address" />
    <Input y={24} placeholder="Email" />
    <Text y={65} text="Used for notifications" />
</FormItem>
```

With multiple eligible controls, set `formItemControl={true}` on the one managed by the form; the others remain independent. Alternatively, set `formItemControl={false}` on independent controls so that exactly one eligible control remains. If multiple controls remain eligible and none is marked, or if multiple controls are all excluded, the item is not bound: its name is omitted from values and submission, and its rules and initial value are not used. If multiple controls are marked, the item displays a configuration error; a submission attempt invokes only `onInvalid` until the conflict is fixed. An item without a supported direct control or a single excluded control is an error. The marker applies only to direct children; use `:form-item-control="true"` in Vue and `[formItemControl]="true"` in Angular.

```tsx
<FormItem name="email">
    <Text text="Email address" />
    <Input y={24} formItemControl placeholder="Email" />
    <Text y={65} text="Used for notifications" />
    <Input y={90} value={filter} onChange={setFilter} />
</FormItem>
```

For example, neither input below is managed, so `search` is omitted from submitted values:

```tsx
<FormItem name="search">
    <Input value={keyword} onChange={setKeyword} />
    <Input y={45} value={filter} onChange={setFilter} />
</FormItem>
```

Explicitly marking a control does not avoid the direct-child scan; both selection methods use the same traversal during form updates.

```tsx
<Form
    initialValues={{ email: '', role: 'Individual' }}
    onSubmit={(values, errors) => {
        if (errors) return; // Do not submit invalid values.
        console.log(values);
    }}
    onInvalid={(errors) => console.error(errors)}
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

`Form` and `FormItem` also support [Common Props](common.html).

**Form props**

| Prop             | Type                                                | Required | Description                                                                                                   |
| ---------------- | --------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| `children`       | Child components                                    | No       | Form items, buttons, and layout components.                                                                   |
| `initialValues`  | `FormValues`                                        | No       | Initial values by field name; takes precedence over control initial values.                                   |
| `controller`     | `FormController`                                    | No       | Created by `createFormController()` to read or set fields.                                                    |
| `onSubmit`       | `(values: FormValues, errors?: FormErrors) => void` | No       | Called after normal validation; `errors` contains any validation failures. Check it before submitting values. |
| `onInvalid`      | `(errors: FormErrors, values: FormValues) => void`  | No       | Called on submission for validator exceptions or configuration conflicts.                                     |
| `onValuesChange` | `(values: FormValues) => void`                      | No       | Called with all current field values when a field changes.                                                    |
| `onReset`        | `() => void`                                        | No       | Called after a reset.                                                                                         |

**FormItem props**

| Prop            | Type             | Required | Default                | Description                                                                          |
| --------------- | ---------------- | -------- | ---------------------- | ------------------------------------------------------------------------------------ |
| `children`      | Child components | Yes      | —                      | Supported direct controls and any additional child components.                       |
| `name`          | `string`         | Yes      | —                      | Nonempty field name, unique within the form.                                         |
| `rules`         | `FormRule[]`     | No       | `[]`                   | Validation rules evaluated in order.                                                 |
| `errorY`        | `number`         | No       | control y + height + 4 | Error text's vertical position relative to the item; its horizontal position is `0`. |
| `errorColor`    | `string`         | No       | `'#d93025'`            | Error text color.                                                                    |
| `errorFontSize` | `number`         | No       | `12`                   | Error text font size.                                                                |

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
- InputNumber fields contain a number or `null` when empty; `required` treats `null` as empty.
- Rules run in order; validators may return a Promise, and thrown or rejected errors appear as `Validation failed: ...`. Required treats whitespace-only strings, empty arrays and `false` as empty. Length applies to strings and arrays; patterns apply to strings.
- Normal validation calls only `onSubmit(values, errors)` when a rule fails, or `onSubmit(values)` when all rules pass. Validator throws, Promise rejections, and multiple marked controls call only `onInvalid(errors, values)`. If both normal failures and exceptions occur, all messages are displayed but `onInvalid` contains only the exceptional errors. These callbacks are for submission; a pending validation that becomes stale invokes neither.
- `onValuesChange(values)` fires for field edits. A reset button restores the current `initialValues` / control defaults, clears errors and calls `onReset()`. Removed fields are omitted from submission. If a callback has an error, use the button's `formAction` instead of submitting manually.
- Angular uses `<canvas-form>` and `<canvas-form-item>` with `(formSubmit)`, `(formInvalid)`, `(valuesChange)`, and `(formReset)` events. The `formSubmit` event is `values` on success and `{ values, errors }` on ordinary validation failure; exceptions emit `formInvalid` with `{ errors, values }` instead.

Create a controller with `createFormController()` from the framework's `/apis` entry point (for example `@web-canvas-ui/react/apis`) and pass it as `controller`. Once mounted, use `controller.getValues()`, `controller.getFieldValue('email')`, or `controller.setFieldValue('email', 'a@example.com')`. Setting a field fires `onValuesChange` and revalidates after a submit, but does not fire the control's `onChange`; arrays returned by the getters are copies. Unknown fields, invalid types, use while unmounted, and sharing a controller between mounted forms throw errors. Angular uses `[controller]`.
{% endraw %}
