---
layout: default
title: 'Tabs and TabItem'
---

{% raw %}
# `<Tabs>` and `<TabItem>`

`Tabs` uses `TabItem` to declare tabs and their corresponding Canvas subtrees. The first `TabItem` is selected by default.

<div class="tabs-api-table" markdown="1">

| <span style="display: inline-block; min-width: 7rem; white-space: nowrap">Component</span> | Prop                                                               | Type                                  | Description                                                                                             |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| <code style="white-space: nowrap">Tabs</code>                                              | `width` / `height`                                                 | `number`                              | Size of the tab container; required. Content is drawn below the header and clipped to the content area. |
| <code style="white-space: nowrap">Tabs</code>                                              | `activeKey` / `defaultActiveKey`                                   | `string`                              | Controlled selected key / uncontrolled initial key.                                                     |
| <code style="white-space: nowrap">Tabs</code>                                              | `headerHeight`                                                     | `number`                              | Header bar height; default `40`.                                                                        |
| <code style="white-space: nowrap">Tabs</code>                                              | `indicatorWidth`                                                   | `number`                              | Indicator line width; defaults to the tab width, is centered, and is capped at the tab width.           |
| <code style="white-space: nowrap">Tabs</code>                                              | `backgroundColor` / `textColor` / `activeColor` / `indicatorColor` | `string`                              | Colors for the tab bar, text, active state, and indicator line.                                         |
| <code style="white-space: nowrap">Tabs</code>                                              | `onChange`                                                         | `(key: string) => void`               | Fires when the selected tab changes.                                                                    |
| <code style="white-space: nowrap">TabItem</code>                                           | `id` / `title`                                                     | `string`                              | Unique identifier and label; required.                                                                  |
| <code style="white-space: nowrap">TabItem</code>                                           | `icon`                                                             | `IconName`                            | Optional built-in icon displayed to the left of the label.                                              |
| <code style="white-space: nowrap">TabItem</code>                                           | `disabled`                                                         | `boolean`                             | Disables clicking on this tab.                                                                          |
| <code style="white-space: nowrap">TabItem</code>                                           | `size`                                                             | `{ width?: number; height?: number }` | Optional in the public type; currently does not determine the header or content area size.              |
| <code style="white-space: nowrap">TabItem</code>                                           | Children                                                           | Canvas UI components                  | Canvas content for this tab.                                                                            |

</div>                                                                       |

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

Vue and uni-app templates support kebab-case attributes, such as
`<Tabs :width="320" :height="180" default-active-key="profile" :indicator-width="80">`.

Angular counterparts are `<canvas-tabs>` and `<canvas-tab-item>`; selection changes use `(activeKeyChange)`.
{% endraw %}
