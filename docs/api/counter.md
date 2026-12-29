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
| `color`        | `string`                  | Number text color; defaults to the theme text color.  |
| `disabled`     | `boolean`                 | Disable both buttons.                                 |
| `onChange`     | `(value: number) => void` | Called when an enabled button changes the value.      |

Values are clamped to `min` and `max`; the corresponding button is disabled at each bound.
Buttons are `28×28` by default, and the displayed number is read-only.

With `staticCache` enabled on Web Canvas, value and bound-state changes can repaint locally. Other scene changes or uncertain paint bounds may require a full redraw.
{% endraw %}
