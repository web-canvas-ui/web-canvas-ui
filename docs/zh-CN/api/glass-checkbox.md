---
layout: default
title: 'GlassCheckbox'
---

{% raw %}
# `<GlassCheckbox>`

| 玻璃表面属性 | 类型                           | 默认值  | 说明                                           |
| ------------ | ------------------------------ | ------- | ---------------------------------------------- |
| `frosted`    | `boolean`                      | `false` | 模糊选项指示器背景，不产生折射变形。           |
| `gradient`   | `{ from: string; to: string }` | —       | 指示器对角渐变，使用可带透明度的十六进制颜色。 |

详情参见[玻璃表面选项](common.html#glass-surface)。

玻璃多选组具有折射效果，悬停时以中心为基准弹性放大。选项、布局、禁用、表单及键盘无障碍行为沿用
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
勾选标记使用 `--canvas-ui-choice-active` 主题色，不提供 `activeColor` 和 `borderColor`。
支持禁用单个选项；减少动态效果时悬停反馈立即切换。玻璃只折射同一 Canvas 中先前绘制的内容；
所在虚拟网格不使用位图缓存。支持 React、Vue、Svelte、Angular 和 uni-app x
（`canvas-glass-checkbox`，`(change)`）。
{% endraw %}
