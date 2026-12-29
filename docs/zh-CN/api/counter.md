---
layout: default
title: 'Counter'
---

{% raw %}
# `<Counter>`

横向只读计数器，包含减号和加号按钮。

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

| 属性           | 类型                      | 说明                           |
| -------------- | ------------------------- | ------------------------------ |
| `value`        | `number`                  | 受控数值。                     |
| `defaultValue` | `number`                  | 非受控初始值，默认 `0`。       |
| `min`、`max`   | `number`                  | 可选的包含边界。               |
| `step`         | `number`                  | 大于零的增减步长，默认 `1`。   |
| `borderRadius` | `number`                  | 按钮圆角，默认 `6`。           |
| `fontSize`     | `number`                  | 数字字体大小，默认 `16`。      |
| `color`        | `string`                  | 数字颜色，默认为主题文字颜色。 |
| `disabled`     | `boolean`                 | 禁用两个按钮。                 |
| `onChange`     | `(value: number) => void` | 数值变化时调用。               |

数值会限制在 `min` 和 `max` 范围内，到达边界时对应按钮会禁用。按钮默认尺寸为 `28×28`，数值只读。

Web Canvas 启用 `staticCache` 时，数值及边界按钮状态变化可局部重绘；场景中其他变化或无法确定绘制范围时会回退全画布重绘。

{% endraw %}
