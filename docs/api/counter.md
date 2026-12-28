---
layout: default
title: 'Counter'
---

{% raw %}
# `<Counter>`

A horizontal, read-only numeric counter with decrement and increment buttons.

```tsx
const [quantity, setQuantity] = useState(3);

<Counter
    x={24}
    y={24}
    value={quantity}
    min={0}
    max={10}
    step={1}
    borderRadius={12}
    fontSize={18}
    color="#000000"
    onChange={setQuantity}
/>;
```

| Prop           | Type                      | Description                                           |
| -------------- | ------------------------- | ----------------------------------------------------- |
| `value`        | `number`                  | Controlled value.                                     |
| `defaultValue` | `number`                  | Initial uncontrolled value; defaults to `0`.          |
| `min`, `max`   | `number`                  | Optional inclusive bounds.                            |
| `step`         | `number`                  | Positive increment/decrement amount; defaults to `1`. |
| `borderRadius` | `number`                  | Button corner radius; defaults to `6`.                |
| `fontSize`     | `number`                  | Number text size; defaults to `16`.                   |
| `color`        | `string`                  | Number text color; defaults to black (`"#000000"`).   |
| `disabled`     | `boolean`                 | Disable both buttons.                                 |
| `onChange`     | `(value: number) => void` | Called when an enabled button changes the value.      |

Values are clamped to `min` and `max`; the corresponding button is disabled at each bound.
Buttons are `28×28` by default, and the displayed number is read-only.
{% endraw %}
