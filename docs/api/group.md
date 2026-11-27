---
layout: default
title: 'Group'
---

{% raw %}
# `<Group>`

Used to group, position, and transform children. Supports [Common Props](#common-props), plus:

| Prop     | Type                                                          | Description                 |
| -------- | ------------------------------------------------------------- | --------------------------- |
| Children | React children / Vue/Svelte slot / Angular content projection | Child Canvas UI components. |

```tsx
<Group x={20} y={30} scaleX={1.2}>
    <Text text="Text inside a group" />
</Group>
```
{% endraw %}
