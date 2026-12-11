---
layout: default
title: 'Group'
---

{% raw %}
# `<Group>`

用于分组、定位和变换子组件。支持[通用属性](common.html)，以及：

| 属性   | 类型                                                          | 说明                |
| ------ | ------------------------------------------------------------- | ------------------- |
| 子组件 | React children / Vue 与 uni-app x slot / Svelte children / Angular content projection | 子 Canvas UI 组件。 |

```tsx
<Group x={20} y={30} scaleX={1.2}>
    <Text text="组内文字" />
</Group>
```
{% endraw %}
