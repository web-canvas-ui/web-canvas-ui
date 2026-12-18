---
layout: default
title: 'GlassSwitch'
---

{% raw %}
# `<GlassSwitch>`

| 玻璃表面属性 | 类型                           | 默认值           | 说明                                       |
| ------------ | ------------------------------ | ---------------- | ------------------------------------------ |
| `frosted`    | `boolean`                      | `false`          | 模糊玻璃轨道背景，不作用于圆形滑块。       |
| `gradient`   | `{ from: string; to: string }` | 开启时使用主题色 | 为玻璃轨道添加对角渐变，不作用于圆形滑块。 |

详情参见[玻璃表面选项](common.html#glass-surface)。

玻璃开关具有背景折射圆钮、悬停弹簧和切换过渡；圆钮移动时变大，到达两端后恢复。
状态与表单行为沿用
[Switch](switch.html)。

| 属性                         | 类型                         | 默认值   | 说明                        |
| ---------------------------- | ---------------------------- | -------- | --------------------------- |
| `checked` / `defaultChecked` | `boolean`                    | `false`  | 受控状态 / 非受控初始状态。 |
| `disabled`                   | `boolean`                    | `false`  | 禁止交互。                  |
| `ariaLabel`                  | `string`                     | `Switch` | 无障碍名称。                |
| `width`                      | `number`                     | `44`     | 开关宽度。                  |
| `height`                     | `number`                     | `24`     | 开关高度。                  |
| `onChange`                   | `(checked: boolean) => void` | —        | 状态改变时调用。            |

```tsx
<GlassSwitch checked={enabled} onChange={setEnabled} ariaLabel="通知" />
```

支持鼠标、触摸及原生无障碍开关的键盘操作。启用减少动态效果时，圆钮移动和悬停反馈立即切换。
圆钮折射同一 Canvas 中先前绘制的内容，不能采样外部 DOM；所在虚拟网格不使用位图缓存。
开关开启时，默认轨道渐变使用 `--canvas-ui-switch-on`，从透明过渡到不透明；可用自定义渐变覆盖。
关闭时没有渐变。整个轨道为玻璃表面，圆形滑块不使用渐变；不提供普通 Switch 的颜色属性。
以上轨道效果适用于共享 Canvas 渲染器；React Native 当前使用主题色绘制开启轨道，
自定义渐变作用于圆形滑块。
支持 React、Vue、Svelte、Angular 和 uni-app x；Angular 选择器为 `canvas-glass-switch`，
通过 `(checkedChange)` 接收状态。
{% endraw %}
