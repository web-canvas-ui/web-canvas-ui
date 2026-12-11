---
layout: default
title: 'GlassCheckbox'
---

{% raw %}
# `<GlassCheckbox>`

玻璃多选组具有折射、悬停时以中心为基准整体放大的弹簧效果和主题蓝色勾选标记。选项、布局、禁用、表单及键盘无障碍行为沿用
[Checkbox](choice.html)。

```tsx
<GlassCheckbox
    options={['邮件', '短信']}
    value={channels}
    onChange={setChannels}
    ariaLabel="通知方式"
/>
```

`value` 和 `defaultValue` 为字符串数组，`onChange` 接收字符串数组。`options`、`direction`、
`gap`、`optionHeight`、`fontSize`、`color`、`disabledColor`、`scaleX` 和 `scaleY` 与 Checkbox 相同。
勾选标记使用 `--canvas-ui-choice-active`，不提供 `activeColor` 和 `borderColor`。
支持禁用单个选项；减少动态效果时悬停反馈立即切换。玻璃只折射同一 Canvas 中先前绘制的内容；
所在虚拟网格不使用位图缓存。支持 React、Vue、Svelte、Angular 和 uni-app x
（`canvas-glass-checkbox`，`(change)`）。
{% endraw %}
