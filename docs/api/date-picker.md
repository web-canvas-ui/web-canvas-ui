---
layout: default
title: 'DatePicker'
---

{% raw %}
# `<DatePicker>`

Canvas-drawn date input; clicking opens the browser's native date picker.

| Prop                               | Type                      |                           Default | Description                                                    |
| ---------------------------------- | ------------------------- | --------------------------------: | -------------------------------------------------------------- |
| `width` / `height`                 | `number`                  |                      `200` / `36` | Control size.                                                  |
| `value`                            | `string`                  |                                 — | Controlled date value, format `YYYY-MM-DD`.                    |
| `defaultValue`                     | `string`                  |                              `""` | Uncontrolled initial date value.                               |
| `placeholder`                      | `string`                  |                   `"Select date"` | Text shown when nothing is selected.                           |
| `minDate` / `maxDate`              | `string`                  |                                 — | Inclusive date bounds, in `YYYY-MM-DD` format.                 |
| `disabled`                         | `boolean`                 |                           `false` | Disables date selection.                                       |
| `fontSize`                         | `number`                  |                              `14` | Text font size.                                                |
| `color`                            | `string`                  |                  theme / `"#333"` | Date text color; icon fallback is `"#666"`.                    |
| `bgColor`                          | `string`                  |                  theme / `"#fff"` | Background color.                                              |
| `borderColor` / `focusBorderColor` | `string`                  | theme / `"#d9d9d9"` / `"#1677ff"` | Normal and focused border colors; listed colors are fallbacks. |
| `borderRadius`                     | `number`                  |                               `4` | Corner radius.                                                 |
| `onChange`                         | `(value: string) => void` |                                 — | Fires when the date changes.                                   |
| `onFocus` / `onBlur`               | `() => void`              |                                 — | Called when focus is gained / lost.                            |

Bounds must be valid dates and `minDate` must not exceed `maxDate`. Out-of-range edits do not call `onChange`; on blur the browser reports the error and the last accepted value is restored. Existing or externally supplied values are not automatically changed when bounds change.Angular uses `<canvas-date-picker>`; date selection listens via `(valueChange)` or `(change)`

{% endraw %}
