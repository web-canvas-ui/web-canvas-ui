---
layout: default
title: 'GlassRadio'
---

{% raw %}
# `<GlassRadio>`

| Glass surface prop | Type                           | Default | Description                                                  |
| ------------------ | ------------------------------ | ------- | ------------------------------------------------------------ |
| `frosted`          | `boolean`                      | `false` | Blur the indicator backdrop without refraction.              |
| `gradient`         | `{ from: string; to: string }` | —       | Diagonal indicator tint; use hex colors with optional alpha. |

See [glass surface options](common.html#glass-surface) for details.

Glass radio group with refractive controls and centered spring hover scaling. Options,
layout, disabled states, form integration and keyboard accessibility follow [Radio](choice.html).

```tsx
<GlassRadio
    options={['Small', 'Medium', 'Large']}
    value={size}
    onChange={setSize}
    ariaLabel="Size"
/>
```

`value` and `defaultValue` are strings; `onChange` receives a string. `options`, `direction`,
`gap`, `optionHeight`, `fontSize`, `color`, `disabledColor`, `scaleX` and `scaleY` work as in Radio.
The indicator uses the `--canvas-ui-choice-active` theme color; `activeColor` and `borderColor` are not supported.
Individual options can be disabled. Reduced motion makes hover feedback immediate.
The glass samples prior Canvas content, not external DOM; containing virtual grids bypass bitmap
caching. Available in React, Vue, Svelte, Angular, and uni-app x (`canvas-glass-radio`, `(change)`).
{% endraw %}
