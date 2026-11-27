---
layout: default
title: 'Tabs and TabItem'
---

{% raw %}
# `<Tabs>` and `<TabItem>`

`Tabs` uses `TabItem` to declare tabs and their corresponding Canvas subtrees. The first `TabItem` is selected by default.

| Component | Prop                                                               | Type                                  | Description                                                                                             |
| --------- | ------------------------------------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `Tabs`    | `width` / `height`                                                 | `number`                              | Size of the tab container; required. Content is drawn below the header and clipped to the content area. |
| `Tabs`    | `activeKey` / `defaultActiveKey`                                   | `string`                              | Controlled selected key / uncontrolled initial key.                                                     |
| `Tabs`    | `headerHeight`                                                     | `number`                              | Header bar height; default `40`.                                                                        |
| `Tabs`    | `backgroundColor` / `textColor` / `activeColor` / `indicatorColor` | `string`                              | Colors for the tab bar, text, active state, and indicator line.                                         |
| `Tabs`    | `onChange`                                                         | `(key: string) => void`               | Fires when the selected tab changes.                                                                    |
| `TabItem` | `id` / `title`                                                     | `string`                              | Unique identifier and label; required.                                                                  |
| `TabItem` | `disabled`                                                         | `boolean`                             | Disables clicking on this tab.                                                                          |
| `TabItem` | `size`                                                             | `{ width?: number; height?: number }` | Optional in the public type; currently does not determine the header or content area size.              |
| `TabItem` | Children                                                           | Canvas UI components                  | Canvas content for this tab.                                                                            |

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

Angular counterparts are `<canvas-tabs>` and `<canvas-tab-item>`; selection changes use `(activeKeyChange)`.
{% endraw %}
