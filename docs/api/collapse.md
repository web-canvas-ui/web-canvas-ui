---
layout: default
title: 'Collapse and CollapseItem'
---

{% raw %}
# `<Collapse>` and `<CollapseItem>`

Each `CollapseItem` header toggles its panel; children serve as panel content.

Headers use a soft tint of the selected theme color in light and dark modes. The indicator on the right shows the expanded state; colors can also be set through component props.

| Component      | Prop                                            | Type                       | Description                                                                                                         |
| -------------- | ----------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `Collapse`     | `width`                                         | `number`                   | Panel width; required.                                                                                              |
| `Collapse`     | `activeKeys` / `defaultActiveKeys`              | `string[]`                 | Controlled expanded items / uncontrolled initial expanded items.                                                    |
| `Collapse`     | `accordion`                                     | `boolean`                  | Default `false`; when `true` only one item can be expanded at a time.                                               |
| `Collapse`     | `headerHeight`                                  | `number`                   | Header bar height; default `40`.                                                                                    |
| `Collapse`     | `borderRadius`                                  | `number`                   | Header corner radius; default `8`.                                                                                  |
| `Collapse`     | `backgroundColor` / `textColor` / `borderColor` | `string`                   | Default background, text, and border colors for all headers.                                                        |
| `Collapse`     | `onChange`                                      | `(keys: string[]) => void` | Fires when the expanded set changes.                                                                                |
| `CollapseItem` | `id` / `title`                                  | `string`                   | Unique panel identifier and title; required.                                                                        |
| `CollapseItem` | `height`                                        | `number`                   | Expanded content height. Defaults to the space its children need, never below `100`; an explicit value always wins. |
| `CollapseItem` | `disabled`                                      | `boolean`                  | Blocks expand/collapse.                                                                                             |
| `CollapseItem` | `backgroundColor` / `textColor` / `borderColor` | `string`                   | Overrides the corresponding colors for this item's header.                                                          |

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

Vue and uni-app templates support kebab-case attributes, such as
`<Collapse :width="320" :default-active-keys="['details']" accordion>`.

Angular counterparts are `<canvas-collapse>` and `<canvas-collapse-item>`; expansion changes use `(activeKeysChange)`.
{% endraw %}
