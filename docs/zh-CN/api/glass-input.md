---
layout: default
title: 'GlassInput'
---

{% raw %}
# `<GlassInput>`

| 玻璃表面属性 | 类型                           | 默认值  | 说明                                         |
| ------------ | ------------------------------ | ------- | -------------------------------------------- |
| `frosted`    | `boolean`                      | `false` | 模糊背景，不产生折射变形。                   |
| `gradient`   | `{ from: string; to: string }` | —       | 表面对角渐变，使用可带透明度的十六进制颜色。 |

详情参见[玻璃表面选项](common.html#glass-surface)。

玻璃输入框具有背景折射，焦点边框默认使用玻璃高光色。编辑、选区、输入法、表单及无障碍行为沿用
[Input](input.html)。

```tsx
<GlassInput width={280} value={name} onChange={setName} placeholder="姓名" clearable />
```

支持普通 Input 的属性，但 `bgColor` 由玻璃表面替代。表面保持静止，确保原生编辑区域、
文字和光标位置一致。玻璃只折射同一 Canvas 中先前绘制的内容；所在虚拟网格不使用位图缓存。
支持 React、Vue、Svelte、Angular 和 uni-app x；Angular 使用 `canvas-glass-input` 与 `(valueChange)`。
{% endraw %}
