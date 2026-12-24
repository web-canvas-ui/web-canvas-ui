---
layout: default
title: 'GlassTabs'
---

{% raw %}
# `<GlassTabs>`

| 玻璃表面属性 | 类型                           | 默认值  | 说明                                           |
| ------------ | ------------------------------ | ------- | ---------------------------------------------- |
| `frosted`    | `boolean`                      | `false` | 模糊玻璃底座背景，不产生折射变形。             |
| `gradient`   | `{ from: string; to: string }` | —       | 为玻璃控件底层添加对角渐变，不作用于滑动镜片。 |

详情参见[玻璃表面选项](common.html#glass-surface)。

独立的玻璃分段选择器，选中镜片会在选项间滑动。它不包含内容面板；可根据选中值自行切换内容。

| 属性                     | 类型                                                                                     | 默认值           | 说明                                             |
| ------------------------ | ---------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------ |
| `options`                | `Array<string \| { label: string; value: string; disabled?: boolean; icon?: IconName }>` | 必需             | 按顺序显示的选项，可选内置图标，显示在文字上方。 |
| `value` / `defaultValue` | `string`                                                                                 | 无               | 受控选中值 / 非受控初始值；未指定时不选中。      |
| `width` / `height`       | `number`                                                                                 | 每项 `96` / `44` | 控件尺寸。                                       |
| `ariaLabel`              | `string`                                                                                 | —                | 选项组的无障碍名称。                             |
| `fontSize`               | `number`                                                                                 | `12`             | 标签字号。                                       |
| `fontWeight`             | `'normal' \| 'bold'`                                                                     | `'normal'`       | 标签字重。                                       |
| `activeColor`            | `string`                                                                                 | 主题选中色       | 选中选项的图标和文字颜色。                       |
| `disabled`               | `boolean`                                                                                | `false`          | 禁止整个控件交互。                               |
| `onChange`               | `(value: string) => void`                                                                | —                | 选中值变更时调用。                               |

```tsx
<GlassTabs
    width={300}
    ariaLabel="时间范围"
    options={[
        { label: '日', value: 'day', icon: 'sun' },
        { label: '周', value: 'week', icon: 'calendar' },
        { label: '月', value: 'month', icon: 'moon' },
    ]}
    defaultValue="week"
    activeColor="#722ed1"
    onChange={(value) => console.log(value)}
/>
```

Vue 和 uni-app 的模板使用 `active-color="#722ed1"`，Svelte 和 React Native 使用
`activeColor="#722ed1"`，Angular 使用 `activeColor="#722ed1"`。uni-app 的 `WCanvas`
节点通过 `props: { activeColor: '#722ed1' }` 设置。
使用 `fontWeight="bold"` 可加粗标签（Vue 和 uni-app 模板使用 `font-weight="bold"`）。

支持点击、拖动及原生单选键盘操作；共享 Canvas 渲染器中，按住拖动镜片时会像 GlassButton 一样放大回弹，悬停时不会放大。
系统启用减少动态效果时选中镜片直接跳转。
可作为 `FormItem` 的单选字段使用。Vue、Svelte 和 Angular 均支持；Angular 选择器为
`canvas-glass-tabs`，选中值变化可使用 `(valueChange)`。
React Native 当前将自定义 `gradient` 应用于滑动镜片，而非背景。

React Native Web 中点击画布外部会触发表单失焦校验。原生平台请用 `CanvasTouchRoot`
包住 Canvas 和周围的原生控件，以检测外部触摸：

```tsx
<CanvasTouchRoot style={{ flex: 1 }}>{/* Canvas 和周围的原生控件 */}</CanvasTouchRoot>
```
{% endraw %}
