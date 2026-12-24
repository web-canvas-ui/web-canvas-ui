---
layout: default
title: 'Menu'
---

{% raw %}
# `<Menu>`

A nested, collapsible side menu. Each item can contain `children` to any depth. Parent items
can use `icon` to show a built-in icon to the left of the label. Parent items expand or collapse,
with their indicators aligned to the right. Mouse hover highlights enabled rows; selecting a leaf
highlights its ancestors' text and icons without changing their backgrounds. A menu with a fixed
`height` scrolls by wheel or content drag, and its scrollbar thumb is draggable. 

Menu colors follow the active light/dark and primary-color theme unless overridden by color props.

| Prop                                               | Type                       |     Default | Description                                                                      |
| -------------------------------------------------- | -------------------------- | ----------: | -------------------------------------------------------------------------------- |
| `items`                                            | `MenuItemData[]`           |    required | Recursive menu items; keys must be unique and non-empty.                         |
| `MenuItemData.icon`                                | `string`                   |           — | Pass a built-in name to show its icon; unknown names are ignored.                |
| `width` / `height`                                 | `number`                   | `240 / 320` | Menu viewport dimensions.                                                        |
| `itemHeight` / `indent`                            | `number`                   |   `36 / 16` | Row height and horizontal offset per nesting level.                              |
| `selectedKey`                                      | `string`                   |           — | Controlled selected leaf key; ancestors highlight their text and icons.          |
| `defaultSelectedKey`                               | `string`                   |           — | Initial selected leaf key when uncontrolled; ancestors highlight text and icons. |
| `expandedKeys`                                     | `string[]`                 |           — | Controlled expanded parent keys.                                                 |
| `defaultExpandedKeys`                              | `string[]`                 |        `[]` | Initial expanded parent keys when uncontrolled.                                  |
| `disabled`                                         | `boolean`                  |     `false` | Disables menu interaction.                                                       |
| `backgroundColor` / `textColor`                    | `string`                   |       theme | Menu background and item text colors.                                            |
| `hoverBackgroundColor`                             | `string`                   |       theme | Background color for the row under the mouse.                                    |
| `selectedColor` / `selectedBackgroundColor`        | `string`                   |       theme | Selected text/icon color; only the selected leaf gets a background.              |
| `disabledColor` / `borderColor` / `scrollbarColor` | `string`                   |       theme | Disabled text, border, and legacy scrollbar thumb color.                         |
| `showScrollbar`                                   | `boolean`                  |       `true` | Whether to show and drag the scrollbar.                                          |
| `scrollbarWidth`                                  | `number`                   |         `6` | Scrollbar track width in logical pixels.                                         |
| `scrollbarThumbMinHeight`                         | `number`                   |        `18` | Minimum scrollbar thumb height in logical pixels.                                |
| `scrollbarTrackColor` / `scrollbarThumbColor`     | `string \| CanvasPaint`    |       theme | Scrollbar track and thumb colors or gradients.                                   |
| `scrollbarRadius`                                 | `number`                   |         `3` | Scrollbar track and thumb corner radius.                                         |
| `scrollbarThumbInset`                             | `number`                   |         `1` | Horizontal thumb inset.                                                          |
| `fontSize`                                         | `number`                   |        `14` | Item label font size.                                                            |
| `onSelect`                                         | `(key, item) => void`      |           — | Fires when a leaf item is selected.                                              |
| `onExpandedChange`                                 | `(keys: string[]) => void` |           — | Fires when an item's expanded state changes.                                     |

```tsx
const items: MenuItemData[] = [
    {
        key: 'docs',
        label: 'Documentation',
        icon: 'folder',
        children: [
            { key: 'intro', label: 'Introduction' },
            {
                key: 'components',
                label: 'Components',
                children: [{ key: 'input', label: 'Input' }],
            },
        ],
    },
];

<Menu
    x={0}
    y={0}
    width={240}
    height={320}
    items={items}
    defaultExpandedKeys={['docs', 'components']}
    defaultSelectedKey="input"
    onSelect={(key) => console.log(key)}
/>;
```

Angular uses `<canvas-menu>` with `[items]`, `(select)`, and `(expandedKeysChange)`.
{% endraw %}
