---
layout: default
title: 'Group'
---

{% raw %}
# `<Group>`

用于分组、定位和变换子组件。支持[通用属性](common.html)，以及：

React Native 中，设置旋转或缩放属性的 Group 使用独立原生画布层。其内容不包含在父 Canvas 导出中；层级及弹层表现可能不同，并受设备 WebGPU 纹理尺寸上限限制。变换后的 Group 不能作为 Tooltip 或 Popover 的触发器，应将弹层放在 Group 内部。添加或移除变换属性会重新挂载组内内容；如需保留状态，请始终传入这些属性。

| 属性   | 类型                                                                                  | 说明                |
| ------ | ------------------------------------------------------------------------------------- | ------------------- |
| 子组件 | React children / Vue 与 uni-app x slot / Svelte children / Angular content projection | 子 Canvas UI 组件。 |

```tsx
<Group x={20} y={30} scaleX={1.2}>
    <Text text="组内文字" />
</Group>
```
{% endraw %}
