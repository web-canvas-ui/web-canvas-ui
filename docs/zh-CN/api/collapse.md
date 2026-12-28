---
layout: default
title: 'Collapse 和 CollapseItem'
---

{% raw %}
# `<Collapse>` 和 `<CollapseItem>`

每个 `CollapseItem` 的标题栏可点击展开或折叠，子组件作为面板内容。

标题栏采用柔和的主题色，支持浅色、深色及内置主色主题；右侧箭头表示展开状态。颜色也可通过组件属性设置。

| 组件           | 属性                                            | 类型                       | 说明                                                                         |
| -------------- | ----------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------- |
| `Collapse`     | `width`                                         | `number`                   | 面板宽度，必需。                                                             |
| `Collapse`     | `activeKeys` / `defaultActiveKeys`              | `string[]`                 | 受控展开项 / 非受控初始展开项。                                              |
| `Collapse`     | `accordion`                                     | `boolean`                  | 默认 `false`；为 `true` 时单项展开。                                         |
| `Collapse`     | `headerHeight`                                  | `number`                   | 标题栏高度，默认 `40`。                                                      |
| `Collapse`     | `borderRadius`                                  | `number`                   | 标题栏圆角半径，默认 `8`。                                                   |
| `Collapse`     | `backgroundColor` / `textColor` / `borderColor` | `string`                   | 所有标题栏的默认背景、文字和边框颜色。                                       |
| `Collapse`     | `onChange`                                      | `(keys: string[]) => void` | 展开项变化回调。                                                             |
| `CollapseItem` | `id` / `title`                                  | `string`                   | 面板唯一标识和标题，必需。                                                   |
| `CollapseItem` | `height`                                        | `number`                   | 展开内容高度。默认按子节点所需空间计算，且不低于 `100`；显式指定时始终生效。 |
| `CollapseItem` | `disabled`                                      | `boolean`                  | 禁止展开/折叠。                                                              |
| `CollapseItem` | `backgroundColor` / `textColor` / `borderColor` | `string`                   | 覆盖该项标题栏的颜色。                                                       |

```tsx
<Collapse width={320} defaultActiveKeys={['details']} accordion borderRadius={12}>
    <CollapseItem id="details" title="Details" height={72}>
        <Text x={12} y={8} text="Panel content" />
    </CollapseItem>
    <CollapseItem id="more" title="More">
        <Text x={12} y={8} text="Another panel" />
    </CollapseItem>
</Collapse>
```

Vue 和 uni-app 模板支持短横线属性，例如
`<Collapse :width="320" :default-active-keys="['details']" accordion>`。

Angular 对应 `<canvas-collapse>` 和 `<canvas-collapse-item>`，展开项变化使用 `(activeKeysChange)`。
{% endraw %}
