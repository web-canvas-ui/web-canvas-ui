---
layout: default
title: 'Radio 和 Checkbox'
---

{% raw %}
# `<Radio>` 和 `<Checkbox>`

两者都接受 `options` 选项数组；Radio 单选，Checkbox 多选。字符串选项的 label 和 value 相同，也可以传 `{ label, value, disabled }` 对象。

横向选项组宽度由选项计算；纵向选项组基础宽度为 200，高度由选项计算。可使用 `scaleX` 和 `scaleY` 缩放。
已移除的 `width`、`height` 和 `size` 属性传入时会报错。

| 属性                                                      | 类型                                                                    |                                                    默认值 | 说明                                                 |
| --------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------: | ---------------------------------------------------- |
| `options`                                                 | `Array<string \| ChoiceOption>`                                         |                                                      必需 | 选项列表。                                           |
| `value`                                                   | Radio: `string`; Checkbox: `string[]`                                   |                                                         — | 受控选中值。                                         |
| `defaultValue`                                            | Radio: `string`; Checkbox: `string[]`                                   |                                                         — | 非受控初始选中值。                                   |
| `direction`                                               | `"horizontal" \| "vertical"`                                            |                                            `"horizontal"` | 选项排列方向。                                       |
| `disabled`                                                | `boolean`                                                               |                                                   `false` | 禁用整个选项组。                                     |
| `gap` / `optionHeight`                                    | `number`                                                                |                                               `12` / `28` | 选项间距和选项高度。                                 |
| `fontSize`                                                | `number`                                                                |                                                      `14` | 选项文字字号。                                       |
| `color` / `activeColor` / `disabledColor` / `borderColor` | `string`                                                                | 主题 / `"#333"` / `"#1677ff"` / `"#bfbfbf"` / `"#d9d9d9"` | 文字、选中态、禁用选项和边框颜色；所列颜色为后备值。 |
| `onChange`                                                | Radio: `(value: string) => void`; Checkbox: `(value: string[]) => void` |                                                         — | 选中项变化回调。                                     |

```tsx
<Radio options={['Small', 'Medium', 'Large']} value={size} onChange={setSize} />
<Checkbox options={['Email', 'SMS']} value={channels} onChange={setChannels} />
```

Angular 分别使用 `<canvas-date-picker>`, `<canvas-radio>` 和 `<canvas-checkbox>`；日期选择通过 `(valueChange)` 或 `(change)` 监听，Radio/Checkbox 使用 `(change)`。
{% endraw %}
