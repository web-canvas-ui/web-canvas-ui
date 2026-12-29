---
layout: default
title: InputNumber
---

{% raw %}
# `<InputNumber>`

A numeric text input with increment and decrement buttons. Unlike `<Input type="number">`, its value and change callback are numeric.

```tsx
const [quantity, setQuantity] = useState<number | null>(2);

<InputNumber
    x={20}
    y={20}
    min={0}
    max={10}
    step={0.5}
    value={quantity}
    onChange={setQuantity}
    ariaLabel="Quantity"
/>;
```

| Prop                                                                  | Type                         | Default                      | Description                                                                              |
| --------------------------------------------------------------------- | ---------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------- |
| `value`                                                               | `number` / `null`            | —                            | Controlled value; update it in `onChange`.                                               |
| `defaultValue`                                                        | `number` / `null`            | `null`                       | Initial uncontrolled value.                                                              |
| `min`, `max`                                                          | `number`                     | —                            | Optional finite bounds; `min` must not exceed `max`.                                     |
| `step`                                                                | `number`                     | `1`                          | Positive finite increment. Decimal steps are supported.                                  |
| `width`                                                               | `number`                     | `200`                        | Width, greater than 24. Height is `fontSize * 1.35 + padding * 2`.                       |
| `placeholder`, `ariaLabel`                                            | `string`                     | —                            | Placeholder and accessible input name.                                                   |
| `disabled`, `readOnly`                                                | `boolean`                    | `false`                      | Disable the control or prevent editing and stepping.                                     |
| `fontSize`, `fontFamily`, `padding`                                   | `number`, `string`, `number` | `14`, system font stack, `8` | Text metrics; the default font prioritizes `system-ui` and falls back to platform fonts. |
| `color`, `bgColor`, `borderColor`, `focusBorderColor`, `borderRadius` | `string` / `number`          | Input theme                  | Styling, shared with Input.                                                              |
| `onChange`                                                            | `(value) => void`            | —                            | Called with a number or `null` when the value changes.                                   |
| `onFocus`, `onBlur`                                                   | `() => void`                 | —                            | Focus callbacks; normalization precedes `onBlur`.                                        |

Clearing produces `null`. While editing, incomplete or invalid text does not emit a value; on blur it reverts to the last valid value. A valid typed number may temporarily exceed the bounds; it is clamped on blur. The step buttons and Up/Down keys clamp immediately; from empty they step from zero clamped to the bounds. Initial and controlled values are not automatically clamped until edited or blurred. JavaScript number precision applies.

Inside a `FormItem`, the field value is a number or `null`; `required` rejects `null`. The input exposes a spinbutton and the buttons are keyboard accessible. Vue uses `:value` / `:onChange`; Angular uses `<canvas-input-number>` and `(valueChange)`; Svelte exports `InputNumber`.
{% endraw %}
