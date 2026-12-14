---
layout: default
title: 'Switch'
---

{% raw %}
# `<Switch>`

开关控件。支持[通用属性](common.html)。

| 属性             | 类型                         |             默认值 | 说明               |
| ---------------- | ---------------------------- | -----------------: | ------------------ |
| `width`          | `number`                     |               `44` | 开关宽度。         |
| `height`         | `number`                     |               `24` | 开关高度。         |
| `checked`        | `boolean`                    |                  — | 受控开关状态。     |
| `defaultChecked` | `boolean`                    |            `false` | 非受控初始状态。   |
| `disabled`       | `boolean`                    |            `false` | 禁止切换。         |
| `onColor`        | `string`                     | 主题 / `"#1677ff"` | 开启时的轨道颜色。 |
| `offColor`       | `string`                     | 主题 / `"#d9d9d9"` | 关闭时的轨道颜色。 |
| `thumbColor`     | `string`                     |    主题 / `"#fff"` | 滑块颜色。         |
| `onChange`       | `(checked: boolean) => void` |                  — | 状态变化回调。     |
{% endraw %}
