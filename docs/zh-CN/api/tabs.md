---
layout: default
title: 'Tabs 和 TabItem'
---

{% raw %}
# `<Tabs>` 和 `<TabItem>`

`Tabs` 用 `TabItem` 声明标签和对应 Canvas 子树。默认选中第一个 TabItem。

<div class="tabs-api-table" markdown="1">

| <span style="display: inline-block; min-width: 7rem; white-space: nowrap">组件</span> | 属性                                                               | 类型                                  | 说明                                                     |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------- | -------------------------------------------------------- |
| <code style="white-space: nowrap">Tabs</code>                                         | `width` / `height`                                                 | `number`                              | 标签容器尺寸，必需。内容在标签栏下方绘制并裁剪到内容区。 |
| <code style="white-space: nowrap">Tabs</code>                                         | `activeKey` / `defaultActiveKey`                                   | `string`                              | 受控选中项 / 非受控初始项。                              |
| <code style="white-space: nowrap">Tabs</code>                                         | `headerHeight`                                                     | `number`                              | 标签栏高度，默认 `40`。                                  |
| <code style="white-space: nowrap">Tabs</code>                                         | `indicatorWidth`                                                   | `number`                              | 指示线宽度，默认与标签等宽，居中显示且不会超过标签宽度。 |
| <code style="white-space: nowrap">Tabs</code>                                         | `backgroundColor` / `textColor` / `activeColor` / `indicatorColor` | `string`                              | 标签栏、文字、选中态和指示线颜色。                       |
| <code style="white-space: nowrap">Tabs</code>                                         | `onChange`                                                         | `(key: string) => void`               | 标签切换回调。                                           |
| <code style="white-space: nowrap">TabItem</code>                                      | `id` / `title`                                                     | `string`                              | 标签唯一标识和标题，必需。                               |
| <code style="white-space: nowrap">TabItem</code>                                      | `icon`                                                             | `IconName`                            | 可选内置图标，显示在文字左侧。                           |
| <code style="white-space: nowrap">TabItem</code>                                      | `disabled`                                                         | `boolean`                             | 禁用标签点击。                                           |
| <code style="white-space: nowrap">TabItem</code>                                      | `size`                                                             | `{ width?: number; height?: number }` | 类型中可选；当前不用于决定标签栏或内容区尺寸。           |
| <code style="white-space: nowrap">TabItem</code>                                      | 子组件                                                             | Canvas UI 组件                        | 该标签的 Canvas 内容。                                   |

</div>                                                                  |

```tsx
<Tabs width={320} height={180} defaultActiveKey="profile">
    <TabItem id="profile" title="Profile" icon="user">
        <Text x={12} y={12} text="Profile content" />
    </TabItem>
    <TabItem id="settings" title="Settings" icon="settings">
        <Text x={12} y={12} text="Settings content" />
    </TabItem>
</Tabs>
```

Vue 和 uni-app 模板支持短横线属性，例如
`<Tabs :width="320" :height="180" default-active-key="profile" :indicator-width="80">`。

Angular 对应 `<canvas-tabs>` 和 `<canvas-tab-item>`，选中项变更使用 `(activeKeyChange)`。
{% endraw %}
