---
layout: default
title: InputNumber 数字输入框
---

{% raw %}
# `<InputNumber>`

支持直接输入及上下步进的数字输入框。与 `<Input type="number">` 不同，值及变化回调使用数字类型。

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
    ariaLabel="数量"
/>;
```

| 属性                                                                  | 类型                         | 默认值                  | 说明                                                      |
| --------------------------------------------------------------------- | ---------------------------- | ----------------------- | --------------------------------------------------------- |
| `value`                                                               | `number` / `null`            | —                       | 受控值，需在 `onChange` 中更新。                          |
| `defaultValue`                                                        | `number` / `null`            | `null`                  | 非受控初值。                                              |
| `min`、`max`                                                          | `number`                     | —                       | 可选的有限数边界；`min` 不可大于 `max`。                  |
| `step`                                                                | `number`                     | `1`                     | 正有限数步长，支持小数。                                  |
| `width`                                                               | `number`                     | `200`                   | 宽度，须大于 24；高度为 `fontSize * 1.35 + padding * 2`。 |
| `placeholder`、`ariaLabel`                                            | `string`                     | —                       | 占位文本和无障碍名称。                                    |
| `disabled`、`readOnly`                                                | `boolean`                    | `false`                 | 禁用控件，或禁止编辑和步进。                              |
| `fontSize`、`fontFamily`、`padding`                                   | `number`、`string`、`number` | `14`、`sans-serif`、`8` | 字体和内边距。                                            |
| `color`、`bgColor`、`borderColor`、`focusBorderColor`、`borderRadius` | `string` / `number`          | Input 主题              | 与 Input 相同的样式属性。                                 |
| `onChange`                                                            | `(value) => void`            | —                       | 数值变化时调用，传入数字或 `null`。                       |
| `onFocus`、`onBlur`                                                   | `() => void`                 | —                       | 焦点回调；失焦修正先于 `onBlur`。                         |

清空后值为 `null`。输入中未完成或无效的文本不会触发数值回调，失焦时恢复上一个有效值；有效数字可暂时越界，失焦时修正到范围内。步进按钮及上下方向键立即限制在范围内；空值时从限制到范围内的零开始步进。初值和受控值不会自动修正，编辑或失焦后才会限制范围。数值精度遵循 JavaScript number。

在 `FormItem` 中，字段值为数字或 `null`，`required` 会校验空值。输入框暴露 spinbutton 无障碍语义，步进按钮支持键盘操作。Vue 使用 `:value` / `:onChange`；Angular 使用 `<canvas-input-number>` 和 `(valueChange)`；Svelte 从对应适配器导出 `InputNumber`。
{% endraw %}
