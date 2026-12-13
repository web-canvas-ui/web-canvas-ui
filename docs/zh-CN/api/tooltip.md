---
layout: default
title: Tooltip 文字提示
---

{% raw %}
# `<Tooltip>`

`Tooltip` 在鼠标悬停或键盘聚焦其唯一的 Canvas 子组件时显示文字提示。

```tsx
<Tooltip x={20} y={80} text="保存当前修改">
    <Button text="保存" />
</Tooltip>
```

| 属性           | 类型                                     | 默认值  | 说明                                 |
| -------------- | ---------------------------------------- | ------- | ------------------------------------ |
| `text`         | `string`                                 | 必需    | 提示文字，会在画布内换行。           |
| `placement`    | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | 首选位置；靠近画布边缘时翻转或调整。 |
| `open`         | `boolean`                                | —       | 受控显示状态。                       |
| `defaultOpen`  | `boolean`                                | `false` | 非受控初始显示状态。                 |
| `disabled`     | `boolean`                                | `false` | 禁止打开。                           |
| `onOpenChange` | `(open: boolean) => void`                | —       | 请求改变显示状态时调用。             |
| `children`     | 一个 Canvas 组件                         | 必需    | 触发控件；其位置相对于 Tooltip。     |

提示显示在其他 Canvas 内容之上，可以超出 ScrollView，但不能超出 Canvas。鼠标和焦点离开后或按 Esc 时关闭；触发控件聚焦时会提供无障碍描述。需要交互内容时请使用 [Popover](popover.html)。

Vue 使用 `:default-open`；Angular 使用 `<canvas-tooltip>`，回调用 `[onOpenChange]` 或 `(openChange)`；Svelte 从对应适配器导入 `Tooltip`。

React Native 使用原生覆盖层显示提示，而非 WebGPU 绘制，因此 Canvas 导出不包含提示。原生控件会接收无障碍提示；网页端能否暴露该提示取决于 React Native Web 的实现。触摸本身不会打开提示。React Native ScrollView 内的提示会被视口裁剪。
{% endraw %}
