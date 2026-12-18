---
layout: default
title: 'GlassCard'
---

{% raw %}
# `<GlassCard>`

| Glass surface prop | Type                           | Default | Description                                                |
| ------------------ | ------------------------------ | ------- | ---------------------------------------------------------- |
| `frosted`          | `boolean`                      | `false` | Blur the backdrop without refraction.                      |
| `gradient`         | `{ from: string; to: string }` | —       | Diagonal surface tint; use hex colors with optional alpha. |

See [glass surface options](common.html#glass-surface) for details.

A stationary glass container with a clear center, refractive edges and soft highlights. Children use coordinates relative to the
card and remain interactive; they are not clipped to the rounded card boundary. Like
[GlassButton](glass-button.html), the card samples and refracts content already drawn in the
same Canvas, not DOM elements. Draw the background before the card. Glass rendering costs more
than a plain rectangle and disables virtual-grid bitmap caching for its containing grid.

| Prop               | Type              | Default       | Description                              |
| ------------------ | ----------------- | ------------- | ---------------------------------------- |
| `width` / `height` | `number`          | `300` / `180` | Card dimensions.                         |
| `borderRadius`     | `number`          | `18`          | Corner radius.                           |
| `children`         | Canvas components | —             | Content positioned relative to the card. |

```tsx
<GlassCard x={40} y={30} width={280} height={140}>
    <Text x={20} y={28} text="Glass card" />
    <Button x={20} y={70} text="Open" onClick={open} />
</GlassCard>
```

Common transform props apply to the entire card and its children. The card itself has no click
handler or hover animation. React, Vue, Svelte, Angular, and uni-app x are supported; the Angular
selector is `canvas-glass-card`.
{% endraw %}
