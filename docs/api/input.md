---
layout: default
title: 'Input'
---

{% raw %}
# `<Input>`

Single-line input. The control's appearance is painted onto the Canvas.

| Prop               | Type                                                                        |             Default | Description                                                                        |
| ------------------ | --------------------------------------------------------------------------- | ------------------: | ---------------------------------------------------------------------------------- |
| `width`            | `number`                                                                    |               `200` | Control width. Height is `fontSize * 1.35 + padding * 2`.                          |
| `value`            | `string`                                                                    |                   — | Controlled input value; pair with `onChange` to update.                            |
| `defaultValue`     | `string`                                                                    |                `""` | Uncontrolled initial value.                                                        |
| `placeholder`      | `string`                                                                    |                `""` | Placeholder text.                                                                  |
| `type`             | `"text" \| "password" \| "number" \| "email" \| "tel" \| "url" \| "search"` |            `"text"` | Native input type. Password content is shown as dots on the Canvas.                |
| `fontSize`         | `number`                                                                    |                `14` | Font size.                                                                         |
| `fontFamily`       | `string`                                                                    |   system font stack | Font family. The default prioritizes `system-ui` and falls back to platform fonts. |
| `color`            | `string`                                                                    |    theme / `"#333"` | Input text color.                                                                  |
| `bgColor`          | `string`                                                                    |    theme / `"#fff"` | Background color.                                                                  |
| `borderColor`      | `string`                                                                    | theme / `"#d9d9d9"` | Normal border color.                                                               |
| `focusBorderColor` | `string`                                                                    | theme / `"#1677ff"` | Focused border color.                                                              |
| `borderRadius`     | `number`                                                                    |                 `4` | Corner radius.                                                                     |
| `padding`          | `number`                                                                    |                 `8` | Padding on all sides, in logical pixels.                                           |
| `disabled`         | `boolean`                                                                   |             `false` | Disables input.                                                                    |
| `readOnly`         | `boolean`                                                                   |             `false` | Allows focus and selection without editing.                                        |
| `clearable`        | `boolean`                                                                   |             `false` | Shows a keyboard-accessible clear button for editable non-empty values.            |
| `maxLength`        | `number`                                                                    |                   — | Max character count; a non-negative integer takes effect.                          |
| `onChange`         | `(value: string) => void`                                                   |                   — | Fires when the input changes.                                                      |
| `onFocus`          | `() => void`                                                                |                   — | Fires when focused.                                                                |
| `onBlur`           | `() => void`                                                                |                   — | Fires when blurred.                                                                |

Clearing calls `onChange('')` and is unavailable when disabled or read-only. Input types provide native browser behavior; use Form rules when validation is required.
{% endraw %}
