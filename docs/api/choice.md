---
layout: default
title: 'Radio and Checkbox'
---

{% raw %}
# `<Radio>` and `<Checkbox>`

Both accept an `options` array; Radio is single-select and Checkbox is multi-select. String options use the same value for label and value; you may also pass `{ label, value, disabled }` objects.

| Prop                                                      | Type                                                                    |                                                    Default | Description                                                                      |
| --------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------: | -------------------------------------------------------------------------------- |
| `options`                                                 | `Array<string \| ChoiceOption>`                                         |                                                   Required | Option list.                                                                     |
| `value`                                                   | Radio: `string`; Checkbox: `string[]`                                   |                                                          — | Controlled selected value.                                                       |
| `defaultValue`                                            | Radio: `string`; Checkbox: `string[]`                                   |                                                          — | Uncontrolled initial value.                                                      |
| `direction`                                               | `"horizontal" \| "vertical"`                                            |                                             `"horizontal"` | Option layout direction.                                                         |
| `width` / `height`                                        | `number`                                                                |                                                       Auto | Control size.                                                                    |
| `size`                                                    | `{ width?: number; height?: number }`                                   |                                                          — | Each dimension takes precedence over `width` / `height`.                         |
| `disabled`                                                | `boolean`                                                               |                                                    `false` | Disables the whole group.                                                        |
| `gap` / `optionHeight`                                    | `number`                                                                |                                                `12` / `28` | Spacing between options and option height.                                       |
| `fontSize`                                                | `number`                                                                |                                                       `14` | Option label font size.                                                          |
| `color` / `activeColor` / `disabledColor` / `borderColor` | `string`                                                                | theme / `"#333"` / `"#1677ff"` / `"#bfbfbf"` / `"#d9d9d9"` | Label, selected, disabled option and border colors; listed colors are fallbacks. |
| `onChange`                                                | Radio: `(value: string) => void`; Checkbox: `(value: string[]) => void` |                                                          — | Fires when the selection changes.                                                |

```tsx
<Radio options={['Small', 'Medium', 'Large']} value={size} onChange={setSize} />
<Checkbox options={['Email', 'SMS']} value={channels} onChange={setChannels} />
```

Angular uses `<canvas-date-picker>`, `<canvas-radio>`, and `<canvas-checkbox>`; date selection listens via `(valueChange)` or `(change)`, and Radio/Checkbox use `(change)`.
{% endraw %}
