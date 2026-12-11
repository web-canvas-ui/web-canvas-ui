---
layout: default
title: 'GlassRadio'
---

{% raw %}
# `<GlassRadio>`

玻璃单选组具有折射、悬停时以中心为基准整体放大的弹簧效果和主题蓝色选中标记。选项、布局、禁用、表单及键盘无障碍行为沿用
[Radio](choice.html)。

```tsx
<GlassRadio options={['小', '中', '大']} value={size} onChange={setSize} ariaLabel="尺寸" />
```

`value` 和 `defaultValue` 为字符串，`onChange` 接收字符串。`options`、`direction`、`gap`、
`optionHeight`、`fontSize`、`color`、`disabledColor`、`scaleX` 和 `scaleY` 与 Radio 相同。
选中标记使用 `--canvas-ui-choice-active`，不提供 `activeColor` 和 `borderColor`。
支持禁用单个选项；减少动态效果时悬停反馈立即切换。玻璃只折射同一 Canvas 中先前绘制的内容；
所在虚拟网格不使用位图缓存。支持 React、Vue、Svelte、Angular 和 uni-app x
（`canvas-glass-radio`，`(change)`）。
{% endraw %}
