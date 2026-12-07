---
layout: default
title: 'GlassButton'
---

{% raw %}
# `<GlassButton>`

Canvas 2D 绘制的玻璃风格按钮，支持[通用属性](common.html)，复用
[Button](button.html) 的点击、键盘、禁用以及 Form 提交/重置行为。

视觉灵感来自 [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass)。
引擎采样 Canvas 中已经绘制的背景，经过两遍透镜变形，使中央基本保持原样，边缘的图片和形状
出现放大、弯曲效果；多层厚边、高光和悬浮阴影增加玻璃的立体感。
这是 Canvas 2D 的 Liquid Glass 近似，**不是物理 WebGL 折射，也不提供背景模糊**。
没有独立的持续动画循环。

只提供透明玻璃搭配深色文字，没有着色材质，也不开放背景、文字或边框颜色自定义。
需要颜色时，在按钮后方先绘制有颜色的 Rect 或其他内容，背景会透过玻璃显现。
普通 Button 的颜色属性不适用于 GlassButton。

背景内容必须在同一 Canvas 树中**先于 GlassButton 绘制**，无法采样 Canvas 外面的 DOM。
图片需要真正解码并绘制进 Canvas；使用原生 DOM 后备层显示的媒体无法参与变形。
仅在引擎重绘时复制背景，复用两张局部画布并限制分条绘制次数，不做逐像素读取。
含 GlassButton 的虚拟 Grid 会停用位图缓存，保证后方背景更新能正确反映。
大量玻璃按钮的绘制开销仍高于普通按钮。

| 属性               | 类型                          | 默认值       | 说明                       |
| ------------------ | ----------------------------- | ------------ | -------------------------- |
| `width` / `height` | `number`                      | `120` / `40` | 按钮尺寸。                 |
| `text` / 子文本    | `string` / `string \| number` | —            | 按钮文字；`text` 优先。    |
| `borderRadius`     | `number`                      | 高度的一半   | 圆角。                     |
| `fontSize`         | `number`                      | `15`         | 字体大小。                 |
| `disabled`         | `boolean`                     | `false`      | 禁止交互并降低透明度。     |
| `formAction`       | `'submit' \| 'reset'`         | —            | 操作最近的 Form。          |
| `onClick`          | `() => void`                  | —            | 完整点击或键盘激活时调用。 |

```tsx
import { Canvas, GlassButton, Rect } from '@web-canvas-ui/react';

<Canvas width={420} height={120}>
    <Rect width={420} height={120} color="#b6d2ef" />
    <GlassButton x={24} y={32} text="取消" onClick={() => console.log('取消')} />
    <Rect x={170} y={32} width={120} height={40} radius={20} color="#7fc8ae" />
    <GlassButton x={170} y={32} text="保存" />
</Canvas>;
```

Vue 和 Svelte 从各自的包导出 `GlassButton`。Angular 导出同名指令，选择器为
`canvas-glass-button`。请放在对应框架的 Canvas 中。阴影会超出按钮本身，请留出边距；
Canvas 和裁剪容器仍会裁剪超出范围的内容。
{% endraw %}
