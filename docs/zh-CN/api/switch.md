---
layout: default
title: 'Switch'
---

{% raw %}
# `<Switch>`

开关控件。支持[通用属性](common.html)。

通过 `onText` 和 `offText` 设置轨道内开启和关闭时的文字，默认不显示。
文字超出可用空间时会被裁剪，不会自动加宽开关。
也可以通过 `onIcon` 和 `offIcon` 设置内置 [Icon](icon.html)；同一状态同时设置文字和图标时优先显示图标。

```tsx
<Switch onText="开" offText="关" />
```

```tsx
<Switch onIcon="check" offIcon="close" />
```

| 属性             | 类型                         |             默认值 | 说明                   |
| ---------------- | ---------------------------- | -----------------: | ---------------------- |
| `width`          | `number`                     |               `44` | 开关宽度。             |
| `height`         | `number`                     |               `24` | 开关高度。             |
| `checked`        | `boolean`                    |                  — | 受控开关状态。         |
| `defaultChecked` | `boolean`                    |            `false` | 非受控初始状态。       |
| `disabled`       | `boolean`                    |            `false` | 禁止切换。             |
| `onColor`        | `string`                     | 主题 / `"#1677ff"` | 开启时的轨道颜色。     |
| `offColor`       | `string`                     | 主题 / `"#d9d9d9"` | 关闭时的轨道颜色。     |
| `thumbColor`     | `string`                     |    主题 / `"#fff"` | 滑块颜色。             |
| `onText`         | `string`                     |                  — | 开启时显示的文字。     |
| `offText`        | `string`                     |                  — | 关闭时显示的文字。     |
| `onIcon`         | `IconName`                   |                  — | 开启时显示的内置图标。 |
| `offIcon`        | `IconName`                   |                  — | 关闭时显示的内置图标。 |
| `onChange`       | `(checked: boolean) => void` |                  — | 状态变化回调。         |
{% endraw %}
