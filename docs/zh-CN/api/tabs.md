---
layout: default
title: 'Tabs 和 TabItem'
---

{% raw %}
# `<Tabs>` 和 `<TabItem>`

`Tabs` 用 `TabItem` 声明标签和对应 Canvas 子树。默认选中第一个 TabItem。

| 组件      | 属性                                                               | 类型                                  | 说明                                                     |
| --------- | ------------------------------------------------------------------ | ------------------------------------- | -------------------------------------------------------- |
| `Tabs`    | `width` / `height`                                                 | `number`                              | 标签容器尺寸，必需。内容在标签栏下方绘制并裁剪到内容区。 |
| `Tabs`    | `activeKey` / `defaultActiveKey`                                   | `string`                              | 受控选中项 / 非受控初始项。                              |
| `Tabs`    | `headerHeight`                                                     | `number`                              | 标签栏高度，默认 `40`。                                  |
| `Tabs`    | `backgroundColor` / `textColor` / `activeColor` / `indicatorColor` | `string`                              | 标签栏、文字、选中态和指示线颜色。                       |
| `Tabs`    | `onChange`                                                         | `(key: string) => void`               | 标签切换回调。                                           |
| `TabItem` | `id` / `title`                                                     | `string`                              | 标签唯一标识和标题，必需。                               |
| `TabItem` | `disabled`                                                         | `boolean`                             | 禁用标签点击。                                           |
| `TabItem` | `size`                                                             | `{ width?: number; height?: number }` | 类型中可选；当前不用于决定标签栏或内容区尺寸。           |
| `TabItem` | 子组件                                                             | Canvas UI 组件                        | 该标签的 Canvas 内容。                                   |

```tsx
<Tabs width={320} height={180} defaultActiveKey="profile">
    <TabItem id="profile" title="Profile">
        <Text x={12} y={12} text="Profile content" />
    </TabItem>
    <TabItem id="settings" title="Settings">
        <Text x={12} y={12} text="Settings content" />
    </TabItem>
</Tabs>
```

Angular 对应 `<canvas-tabs>` 和 `<canvas-tab-item>`，选中项变更使用 `(activeKeyChange)`。
{% endraw %}
