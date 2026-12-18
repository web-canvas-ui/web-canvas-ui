---
layout: default
title: 'GlassSlider'
---

{% raw %}
# `<GlassSlider>`

| 玻璃表面属性 | 类型                           | 默认值                 | 说明                                       |
| ------------ | ------------------------------ | ---------------------- | ------------------------------------------ |
| `frosted`    | `boolean`                      | `false`                | 模糊玻璃轨道背景，不作用于圆形滑块。       |
| `gradient`   | `{ from: string; to: string }` | 主题色，从透明到不透明 | 为已选轨道添加水平渐变，不作用于圆形滑块。 |

详情参见[玻璃表面选项](common.html#glass-surface)。

玻璃滑动条，滑块具有背景折射和悬停弹簧效果。数值与表单行为沿用
[Slider](slider.html)。

| 属性                     | 类型                      | 默认值       | 说明                    |
| ------------------------ | ------------------------- | ------------ | ----------------------- |
| `width` / `height`       | `number`                  | `160` / `32` | 控件尺寸。              |
| `min` / `max`            | `number`                  | `0` / `100`  | 数值范围。              |
| `step`                   | `number`                  | `1`          | 数值步长。              |
| `value` / `defaultValue` | `number`                  | `min`        | 受控值 / 非受控初始值。 |
| `disabled`               | `boolean`                 | `false`      | 禁止交互。              |
| `ariaLabel`              | `string`                  | `Slider`     | 无障碍名称。            |
| `onChange`               | `(value: number) => void` | —            | 数值改变时调用。        |

```tsx
<GlassSlider width={280} min={0} max={100} value={volume} onChange={setVolume} ariaLabel="音量" />
```

支持点击、拖动、触摸和原生范围控件的键盘操作；拖动时圆形滑块会平滑地明显变大。
系统启用减少动态效果时，悬停和拖动的大小变化立即切换。滑块折射同一 Canvas 中先前绘制的内容，不能采样外部 DOM；
拖动繁忙时中间位置可能合并，但会保留最新位置和松开位置。
指针处理不等待画面绘制完成，绘制仍由 Canvas 帧循环统一调度。
拖动期间以最新指针值为准，避免回传的受控值导致圆点回跳；松开后恢复外部数值更新。
范围、步长和禁用状态的变更仍立即生效。
所在虚拟网格不使用位图缓存。默认已选轨道渐变使用 `--canvas-ui-slider-active`，从透明过渡到不透明；
渐变按轨道最大宽度绘制，并裁剪到滑块当前位置。可用自定义渐变覆盖。整条轨道为玻璃表面，
圆形滑块不使用渐变；不提供普通 Slider 的颜色属性。以上轨道效果适用于共享 Canvas 渲染器；
React Native 当前使用主题色绘制已选轨道，自定义渐变作用于圆形滑块。
支持 React、Vue、Svelte、Angular 和 uni-app x；Angular 选择器为 `canvas-glass-slider`，
可通过 `(valueChange)` 接收数值。
{% endraw %}
