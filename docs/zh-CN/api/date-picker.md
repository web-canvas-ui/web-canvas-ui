---
layout: default
title: 'DatePicker'
---

{% raw %}
# `<DatePicker>`

Canvas 绘制日期输入框，点击后使用浏览器原生日期选择器。

| 属性                               | 类型                      |                           默认值 | 说明                                          |
| ---------------------------------- | ------------------------- | -------------------------------: | --------------------------------------------- |
| `width` / `height`                 | `number`                  |                     `200` / `36` | 控件宽高。                                    |
| `value`                            | `string`                  |                                — | 受控日期值，格式为 `YYYY-MM-DD`。             |
| `defaultValue`                     | `string`                  |                             `""` | 非受控初始日期值。                            |
| `placeholder`                      | `string`                  |                  `"Select date"` | 未选择时显示的文本。                          |
| `minDate` / `maxDate`              | `string`                  |                                — | 日期上下限（包含边界），格式为 `YYYY-MM-DD`。 |
| `disabled`                         | `boolean`                 |                          `false` | 禁用日期选择。                                |
| `fontSize`                         | `number`                  |                             `14` | 文字字号。                                    |
| `color`                            | `string`                  |                  主题 / `"#333"` | 日期文字颜色；图标后备色为 `"#666"`。         |
| `bgColor`                          | `string`                  |                  主题 / `"#fff"` | 背景颜色。                                    |
| `borderColor` / `focusBorderColor` | `string`                  | 主题 / `"#d9d9d9"` / `"#1677ff"` | 普通和聚焦边框颜色；所列颜色为后备值。        |
| `borderRadius`                     | `number`                  |                              `4` | 圆角半径。                                    |
| `onChange`                         | `(value: string) => void` |                                — | 日期变化回调。                                |
| `onFocus` / `onBlur`               | `() => void`              |                                — | 获取 / 失去焦点时回调。                       |

上下限必须是有效日期，且 `minDate` 不能晚于 `maxDate`。超出范围的编辑不会触发 `onChange`；失焦时浏览器提示错误并恢复上一次接受的值。更改范围不会自动修改已有值或外部传入的值。Angular 使用 `<canvas-date-picker>`；日期选择通过 `(valueChange)` 或 `(change)` 监听

{% endraw %}
