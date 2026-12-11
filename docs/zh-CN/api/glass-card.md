---
layout: default
title: 'GlassCard'
---

{% raw %}
# `<GlassCard>`

静态白色半透明磨砂玻璃容器，可包含其他 Canvas 组件。子组件坐标相对于卡片，仍可正常交互；
内容不会按卡片圆角裁剪。与 [GlassButton](glass-button.html) 一样，卡片折射同一
Canvas 中已经绘制的内容，不会采样外部 DOM。请将背景放在卡片之前。玻璃绘制比普通
矩形开销更大，并会关闭所在虚拟网格的位图缓存。

| 属性               | 类型        | 默认值        | 说明                     |
| ------------------ | ----------- | ------------- | ------------------------ |
| `width` / `height` | `number`    | `300` / `180` | 卡片尺寸。               |
| `borderRadius`     | `number`    | `18`          | 圆角半径。               |
| `children`         | Canvas 组件 | —             | 使用卡片相对坐标的内容。 |

```tsx
<GlassCard x={40} y={30} width={280} height={140}>
    <Text x={20} y={28} text="玻璃卡片" />
    <Button x={20} y={70} text="打开" onClick={open} />
</GlassCard>
```

通用变换属性会作用于整张卡片及子组件；卡片本身没有点击事件或悬停动画。
支持 React、Vue、Svelte、Angular 和 uni-app x；Angular 选择器为 `canvas-glass-card`。
{% endraw %}
