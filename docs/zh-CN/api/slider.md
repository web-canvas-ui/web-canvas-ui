---
layout: default
title: 'Slider'
---

{% raw %}
# `<Slider>`

拖动滑块。支持[通用属性](common.html)。
拖动繁忙时中间指针位置可能合并，但会保留最新位置和松开位置。
指针处理不等待画面绘制完成，绘制仍由 Canvas 帧循环统一调度。
拖动期间以最新指针值为准，避免回传的受控值导致圆点回跳；松开后恢复外部数值更新。
范围、步长和禁用状态的变更仍立即生效。

| 属性               | 类型                      |             默认值 | 说明                 |
| ------------------ | ------------------------- | -----------------: | -------------------- |
| `width` / `height` | `number`                  |       `160` / `32` | 滑块宽高。           |
| `min` / `max`      | `number`                  |        `0` / `100` | 最小值和最大值。     |
| `step`             | `number`                  |                `1` | 每次变化的步长。     |
| `value`            | `number`                  |                  — | 受控值。             |
| `defaultValue`     | `number`                  |              `min` | 非受控初始值。       |
| `disabled`         | `boolean`                 |            `false` | 禁用拖动。           |
| `trackColor`       | `string`                  | 主题 / `"#f0f0f0"` | 滑轨颜色。           |
| `activeColor`      | `string`                  | 主题 / `"#1677ff"` | 已选轨道及描边颜色。 |
| `thumbColor`       | `string`                  |    主题 / `"#fff"` | 滑块圆点颜色。       |
| `onChange`         | `(value: number) => void` |                  — | 值变化回调。         |
{% endraw %}
