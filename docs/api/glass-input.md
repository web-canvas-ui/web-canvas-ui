---
layout: default
title: 'GlassInput'
---

{% raw %}
# `<GlassInput>`

| Glass surface prop | Type                           | Default | Description                                                |
| ------------------ | ------------------------------ | ------- | ---------------------------------------------------------- |
| `frosted`          | `boolean`                      | `false` | Blur the backdrop without refraction.                      |
| `gradient`         | `{ from: string; to: string }` | —       | Diagonal surface tint; use hex colors with optional alpha. |

See [glass surface options](common.html#glass-surface) for details.

A glass text input with a refractive background and a glass-highlight focus border by default.
Editing, selection, composition, form integration and accessibility follow [Input](input.html).

```tsx
<GlassInput width={280} value={name} onChange={setName} placeholder="Name" clearable />
```

The regular Input props are supported except `bgColor`, which is replaced by the glass surface.
The surface remains stationary so the native editing overlay, text and caret stay aligned.
The glass samples previously drawn Canvas content, not external DOM; containing virtual grids
cannot use bitmap caching. React, Vue, Svelte, Angular, and uni-app x are supported. Angular uses
`canvas-glass-input` with `(valueChange)`.
{% endraw %}
