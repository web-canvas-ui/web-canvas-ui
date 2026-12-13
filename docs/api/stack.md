---
layout: default
title: Stack layout
---

{% raw %}
# `<Stack>`

Automatically arrange direct children vertically or horizontally without calculating each position.

```tsx
<Stack x={20} y={20} direction="vertical" gap={12} width={240} align="center">
    <Input width={200} placeholder="Name" />
    <Button text="Save" onClick={save} />
</Stack>
```

| Prop              | Type                             | Default      | Description                                                      |
| ----------------- | -------------------------------- | ------------ | ---------------------------------------------------------------- |
| `direction`       | `'vertical'` / `'horizontal'`    | `'vertical'` | Arrangement direction.                                           |
| `gap`             | `number`                         | `0`          | Non-negative finite spacing between visible children.            |
| `align`           | `'start'` / `'center'` / `'end'` | `'start'`    | Cross-axis alignment.                                            |
| `width`, `height` | `number`                         | automatic    | Non-negative finite minimum dimensions; content can expand them. |
| `children`        | components                       | —            | Direct children to arrange.                                      |

Visible children are measured by their bounds, including nested content, rotation, and scale. Direct children's `x` and `y` are offsets from their arranged positions; they do not change their slots or the positions of later children, so overlap is possible. Stack does not clip, flex, or wrap; combine it with [ScrollView](scroll-view.html) when scrolling is needed.

React Native uses its rendered text box (default 100 × 40) for layout rather than measuring intrinsic text size. Set text dimensions explicitly when precise spacing is needed; transformed children use separate native layers as described in [Common Props](common.html).

Affected layouts are remeasured after content or state changes. Stack is not a virtual list: many children or frequently changing complex subtrees increase layout cost. For large, uniform lists, consider [Grid virtualization](grid.html).

Import `Stack` from the appropriate Vue or Svelte entry. In Angular, import `Stack` and use `<canvas-stack direction="horizontal" [gap]="12">`. Do not mix components from different adapters in one Canvas tree.
{% endraw %}
