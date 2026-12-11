---
layout: default
title: 'Group'
---

{% raw %}
# `<Group>`

Used to group, position, and transform children. Supports [Common Props](common.html), plus:

| Prop     | Type                                                          | Description                 |
| -------- | ------------------------------------------------------------- | --------------------------- |
| Children | React children / Vue and uni-app x slot / Svelte children / Angular content projection | Child Canvas UI components. |

```tsx
<Group x={20} y={30} scaleX={1.2}>
    <Text text="Text inside a group" />
</Group>
```
{% endraw %}
