---
layout: default
title: 'Form 和 FormItem'
---

{% raw %}
# `<Form>` 和 `<FormItem>`

`Form` 管理字段值、校验和提交。每个 `FormItem` 的 `name` 必须唯一，并直接包含一个 `Input`、`Textarea`、`DatePicker`、`Radio`、`Checkbox`、`Dropdown`、`Slider`、`Switch` 或 `Upload`。组件位置相对 `FormItem`；不要嵌套 `Form`。

```tsx
<Form
    initialValues={{ email: '', role: '个人' }}
    onSubmit={(values) => console.log(values)}
    onInvalid={(errors) => console.log(errors)}
>
    <FormItem
        x={20}
        y={20}
        name="email"
        rules={[
            { required: true, message: '请输入邮箱' },
            { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '邮箱格式不正确' },
        ]}
    >
        <Input placeholder="邮箱" />
    </FormItem>
    <FormItem x={20} y={90} name="role">
        <Radio options={['个人', '团队']} />
    </FormItem>
    <Button x={20} y={140} text="提交" formAction="submit" />
    <Button x={160} y={140} text="重置" formAction="reset" />
</Form>
```

`Form` 和 `FormItem` 均支持[通用属性](common.html)。

**Form 属性**

| 属性             | 类型                                               | 必需 | 说明                                                     |
| ---------------- | -------------------------------------------------- | ---- | -------------------------------------------------------- |
| `children`       | 子组件                                             | 否   | 表单项、按钮及布局组件。                                 |
| `initialValues`  | `FormValues`                                       | 否   | 按字段名设置初值，优先于控件的初值。                     |
| `controller`     | `FormController`                                   | 否   | 通过 `createFormController()` 创建，用于读取或设置字段。 |
| `onSubmit`       | `(values: FormValues) => void`                     | 否   | 提交且全部字段校验通过时调用。                           |
| `onInvalid`      | `(errors: FormErrors, values: FormValues) => void` | 否   | 提交校验失败时调用。                                     |
| `onValuesChange` | `(values: FormValues) => void`                     | 否   | 字段值改变时调用，传入全部当前字段值。                   |
| `onReset`        | `() => void`                                       | 否   | 重置表单后调用。                                         |

**FormItem 属性**

| 属性            | 类型         | 必需 | 默认值       | 说明                                           |
| --------------- | ------------ | ---- | ------------ | ---------------------------------------------- |
| `children`      | 子组件       | 是   | —            | 必须且只能直接包含一个支持的表单控件。         |
| `name`          | `string`     | 是   | —            | 非空字段名，同一表单内必须唯一。               |
| `rules`         | `FormRule[]` | 否   | `[]`         | 按顺序执行的校验规则。                         |
| `errorY`        | `number`     | 否   | 控件高度 + 4 | 错误文字相对 FormItem 的纵坐标，横坐标为 `0`。 |
| `errorColor`    | `string`     | 否   | `'#d93025'`  | 错误文字颜色。                                 |
| `errorFontSize` | `number`     | 否   | `12`         | 错误文字字号。                                 |

**FormRule 属性**

| 属性        | 类型                                                                                                      | 说明                                                                              |
| ----------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `required`  | `boolean`                                                                                                 | 为 `true` 时，空白字符串、空数组和 `false` 不通过校验；数字 `0` 不视为空。        |
| `minLength` | `number`                                                                                                  | 非空字符串或数组的最小长度。                                                      |
| `maxLength` | `number`                                                                                                  | 非空字符串或数组的最大长度。                                                      |
| `pattern`   | `RegExp`                                                                                                  | 非空字符串必须匹配的正则表达式。                                                  |
| `validator` | `(value: FormValue, values: Readonly<FormValues>) => string \| undefined \| Promise<string \| undefined>` | 支持同步或异步校验；返回错误字符串表示失败，返回 `undefined` 或空字符串表示通过。 |
| `message`   | `string`                                                                                                  | 覆盖该规则失败时的默认错误消息或自定义校验消息。                                  |

- `initialValues` 为各字段设置初值；未指定时采用控件的 `value` / `defaultValue`（Switch 为 `checked` / `defaultChecked`）或控件默认值。`Form` 接管这些字段的值，控件原有 `onChange` 仍会触发。
- `rules` 按顺序执行；自定义校验可返回 Promise，拒绝时显示 `Validation failed: ...`。必填时空白字符串、空数组和 `false` 均视为空。长度规则适用于字符串和数组，正则适用于字符串。
- `onValuesChange(values)` 在字段改变时触发；重置按钮恢复当前 `initialValues` / 控件初值并清除错误，调用 `onReset()`。移除的字段不会出现在提交值中。若回调中有错误，请使用按钮的 `formAction` 而不是自行调用提交。
- Angular 使用 `<canvas-form>`、`<canvas-form-item>`，事件为 `(formSubmit)`、`(formInvalid)`、`(valuesChange)` 和 `(formReset)`。

通过各框架入口导出的 `createFormController()` 创建控制器并传给 `Form` 的 `controller`。表单挂载后可调用 `controller.getValues()`、`controller.getFieldValue('email')` 和 `controller.setFieldValue('email', 'a@example.com')`。设置会触发 `onValuesChange` 和提交后的重新校验，但不触发该控件的 `onChange`；读取的数组为副本。未知字段、类型不匹配、未挂载或同一控制器绑定多个表单都会报错。Angular 使用 `[controller]`。
{% endraw %}
