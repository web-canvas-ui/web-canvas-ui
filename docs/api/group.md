---
layout: default
title: 'Group'
---

{% raw %}
# `<Group>`

Used to group, position, and transform children. Supports [Common Props](common.html), plus:

On React Native, a Group with a rotation or scale prop uses a separate native canvas layer.
Its contents are not included in the parent Canvas export; layering and popup behavior can differ,
and the layer is subject to the device's WebGPU texture size limit. A transformed Group cannot
be the trigger of a Tooltip or Popover; place the popup inside the Group instead. Adding or removing
the transform props remounts the group's contents; keep the props present to preserve their state.

| Prop     | Type                                                                                   | Description                 |
| -------- | -------------------------------------------------------------------------------------- | --------------------------- |
| Children | React children / Vue and uni-app x slot / Svelte children / Angular content projection | Child Canvas UI components. |

```tsx
<Group x={20} y={30} scaleX={1.2}>
    <Text text="Text inside a group" />
</Group>
```
{% endraw %}
