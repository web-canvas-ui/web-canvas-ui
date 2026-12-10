---
layout: default
title: 'Form 和 FormItem'
---

{% raw %}
# `<Form>` 和 `<FormItem>`

`Form` 管理字段值、校验和提交。每个 `FormItem` 的 `name` 必须唯一，可管理直接子控件 `Input`、`Textarea`、`DatePicker`、`Radio`、`Checkbox`、`Dropdown`、`Slider`、`Switch` 或 `Upload`；还可以包含说明内容和自行控制的输入控件。组件位置相对 `FormItem`；不要嵌套 `Form`。

只有一个可选的直接控件时，即使包含其他子组件，也会自动绑定：

```tsx
<FormItem name="email">
    <Text text="邮箱地址" />
    <Input y={24} placeholder="邮箱" />
    <Text y={65} text="用于接收通知" />
</FormItem>
```

存在多个可选控件时，用 `formItemControl={true}` 标记由表单管理的控件，其他控件保持独立；也可给独立控件设置 `formItemControl={false}`，使剩余可选控件只有一个。若有多个可选控件但未指定绑定控件，或多个控件均被排除，该表单项不参与绑定：字段不会出现在表单值或提交结果中，初值和校验规则也不生效。若标记了多个控件，该表单项会显示配置错误；提交时只调用 `onInvalid`，修正后可正常提交。没有支持的直接控件或唯一控件被排除仍会报错。该属性仅用于直接子控件；Vue 使用 `:form-item-control="true"`，Angular 使用 `[formItemControl]="true"`。

```tsx
<FormItem name="email">
    <Text text="邮箱地址" />
    <Input y={24} formItemControl placeholder="邮箱" />
    <Text y={65} text="用于接收通知" />
    <Input y={90} value={filter} onChange={setFilter} />
</FormItem>
```

例如，下面两个输入框均由外部管理，提交结果不会包含 `search`：

```tsx
<FormItem name="search">
    <Input value={keyword} onChange={setKeyword} />
    <Input y={45} value={filter} onChange={setFilter} />
</FormItem>
```

显式标记不会跳过直接子组件的遍历；两种选择方式都会在表单更新时执行同样的遍历。

```tsx
<Form
    initialValues={{ email: '', role: '个人' }}
    onSubmit={(values, errors) => {
        if (errors) return; // 不提交校验失败的值
        console.log(values);
    }}
    onInvalid={(errors) => console.error(errors)}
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

| 属性             | 类型                                                | 必需 | 说明                                                        |
| ---------------- | --------------------------------------------------- | ---- | ----------------------------------------------------------- |
| `children`       | 子组件                                              | 否   | 表单项、按钮及布局组件。                                    |
| `initialValues`  | `FormValues`                                        | 否   | 按字段名设置初值，优先于控件的初值。                        |
| `controller`     | `FormController`                                    | 否   | 通过 `createFormController()` 创建，用于读取或设置字段。    |
| `onSubmit`       | `(values: FormValues, errors?: FormErrors) => void` | 否   | 正常完成校验后调用；未通过时带 `errors`，提交数据前应检查。 |
| `onInvalid`      | `(errors: FormErrors, values: FormValues) => void`  | 否   | 提交时校验器抛错或配置冲突时调用。                          |
| `onValuesChange` | `(values: FormValues) => void`                      | 否   | 字段值改变时调用，传入全部当前字段值。                      |
| `onReset`        | `() => void`                                        | 否   | 重置表单后调用。                                            |

**FormItem 属性**

| 属性            | 类型         | 必需 | 默认值            | 说明                                           |
| --------------- | ------------ | ---- | ----------------- | ---------------------------------------------- |
| `children`      | 子组件       | 是   | —                 | 支持的直接控件及其他子组件。                   |
| `name`          | `string`     | 是   | —                 | 非空字段名，同一表单内必须唯一。               |
| `rules`         | `FormRule[]` | 否   | `[]`              | 按顺序执行的校验规则。                         |
| `errorY`        | `number`     | 否   | 控件 y + 高度 + 4 | 错误文字相对 FormItem 的纵坐标，横坐标为 `0`。 |
| `errorColor`    | `string`     | 否   | `'#d93025'`       | 错误文字颜色。                                 |
| `errorFontSize` | `number`     | 否   | `12`              | 错误文字字号。                                 |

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
- InputNumber 字段的值是数字，未填写时为 `null`；`required` 会将 `null` 视为空值。
- `rules` 按顺序执行；自定义校验可返回 Promise，抛错或拒绝时显示 `Validation failed: ...`。必填时空白字符串、空数组和 `false` 均视为空。长度规则适用于字符串和数组，正则适用于字符串。
- 正常校验未通过时只调用 `onSubmit(values, errors)`，通过时只调用 `onSubmit(values)`。校验器抛错、Promise 拒绝或多个控件被标记等异常只调用 `onInvalid(errors, values)`。普通校验错误与异常同时发生时，界面显示全部错误，但 `onInvalid` 只包含异常信息。这两个回调仅用于提交；校验期间数据变化导致结果过期时，不调用这两个回调。
- `onValuesChange(values)` 在字段改变时触发；重置按钮恢复当前 `initialValues` / 控件初值并清除错误，调用 `onReset()`。移除的字段不会出现在提交值中。若回调中有错误，请使用按钮的 `formAction` 而不是自行调用提交。
- Angular 使用 `<canvas-form>`、`<canvas-form-item>`，事件为 `(formSubmit)`、`(formInvalid)`、`(valuesChange)` 和 `(formReset)`。`formSubmit` 校验通过时传入 `values`，普通校验未通过时传入 `{ values, errors }`；异常时改为触发 `formInvalid`，传入 `{ errors, values }`。

通过框架的 `/apis` 入口（例如 `@web-canvas-ui/react/apis`）导出的 `createFormController()` 创建控制器并传给 `Form` 的 `controller`。表单挂载后可调用 `controller.getValues()`、`controller.getFieldValue('email')` 和 `controller.setFieldValue('email', 'a@example.com')`。设置会触发 `onValuesChange` 和提交后的重新校验，但不触发该控件的 `onChange`；读取的数组为副本。未知字段、类型不匹配、未挂载或同一控制器绑定多个表单都会报错。Angular 使用 `[controller]`。
{% endraw %}
