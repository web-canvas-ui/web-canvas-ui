---
layout: default
title: 'Input'
---

{% raw %}
# `<Input>`

单行输入框。控件外观绘制在 Canvas 上。

| 属性               | 类型                                                                        |             默认值 | 说明                                                 |
| ------------------ | --------------------------------------------------------------------------- | -----------------: | ---------------------------------------------------- |
| `width`            | `number`                                                                    |              `200` | 控件宽度；高度为 `fontSize * 1.35 + padding * 2`。   |
| `value`            | `string`                                                                    |                  — | 受控输入值；使用时应配合 `onChange` 更新。           |
| `defaultValue`     | `string`                                                                    |               `""` | 非受控初始值。                                       |
| `placeholder`      | `string`                                                                    |               `""` | 占位文本。                                           |
| `type`             | `"text" \| "password" \| "number" \| "email" \| "tel" \| "url" \| "search"` |           `"text"` | 原生输入类型；密码在 Canvas 上显示为圆点。           |
| `fontSize`         | `number`                                                                    |               `14` | 字号。                                               |
| `fontFamily`       | `string`                                                                    |         系统字体栈 | 字体族。默认优先使用 `system-ui`，并回退到平台字体。 |
| `color`            | `string`                                                                    |    主题 / `"#333"` | 输入文字颜色。                                       |
| `bgColor`          | `string`                                                                    |    主题 / `"#fff"` | 背景颜色。                                           |
| `borderColor`      | `string`                                                                    | 主题 / `"#d9d9d9"` | 普通边框颜色。                                       |
| `focusBorderColor` | `string`                                                                    | 主题 / `"#1677ff"` | 聚焦时边框颜色。                                     |
| `borderRadius`     | `number`                                                                    |                `4` | 圆角半径。                                           |
| `padding`          | `number`                                                                    |                `8` | 四边内边距，单位为逻辑像素。                         |
| `disabled`         | `boolean`                                                                   |            `false` | 禁用输入。                                           |
| `readOnly`         | `boolean`                                                                   |            `false` | 可聚焦和选择，但不能编辑。                           |
| `clearable`        | `boolean`                                                                   |            `false` | 可编辑且非空时显示支持键盘操作的清空按钮。           |
| `maxLength`        | `number`                                                                    |                  — | 最大字符数；非负整数有效。                           |
| `onChange`         | `(value: string) => void`                                                   |                  — | 输入变化回调。                                       |
| `onFocus`          | `() => void`                                                                |                  — | 获得焦点回调。                                       |
| `onBlur`           | `() => void`                                                                |                  — | 失去焦点回调。                                       |

清空会调用 `onChange('')`；禁用或只读时不可清空。输入类型提供浏览器原生行为，需要校验时请配置 Form 规则。
{% endraw %}
