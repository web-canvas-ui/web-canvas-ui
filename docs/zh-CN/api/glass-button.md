---
layout: default
title: 'GlassButton'
---

{% raw %}
# `<GlassButton>`

| 玻璃表面属性 | 类型                           | 默认值  | 说明                                         |
| ------------ | ------------------------------ | ------- | -------------------------------------------- |
| `frosted`    | `boolean`                      | `false` | 模糊背景，不产生折射变形。                   |
| `gradient`   | `{ from: string; to: string }` | —       | 表面对角渐变，使用可带透明度的十六进制颜色。 |

详情参见[玻璃表面选项](common.html#glass-surface)。

Canvas 2D 绘制的玻璃风格按钮，支持[通用属性](common.html)，复用
[Button](button.html) 的点击、键盘、禁用以及 Form 提交/重置行为。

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

uni-app x 目前仅针对微信小程序适配了玻璃按钮的 2D 离屏画布，其他小程序暂未适配。
实际效果及性能请在目标真机验证。
{% endraw %}
