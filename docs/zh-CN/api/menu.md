---
layout: default
title: 'Menu'
---

{% raw %}
# `<Menu>`

支持无限层级的侧边折叠菜单。

| 属性                                               | 类型                       |      默认值 | 说明                                                     |
| -------------------------------------------------- | -------------------------- | ----------: | -------------------------------------------------------- |
| `items`                                            | `MenuItemData[]`           |        必需 | 递归菜单数据；`key` 必须唯一且非空。                     |
| `MenuItemData.icon`                                | `string`                   |           — | 传入内置图标名以显示图标；无效名称留空且不影响文字显示。 |
| `width` / `height`                                 | `number`                   | `240 / 320` | 菜单视口宽高。                                           |
| `itemHeight` / `indent`                            | `number`                   |   `36 / 16` | 行高及每层的缩进量。                                     |
| `selectedKey`                                      | `string`                   |           — | 受控的叶子项选中 key；父级文字和图标同步高亮。           |
| `defaultSelectedKey`                               | `string`                   |           — | 非受控时的初始选中 key；父级文字和图标同步高亮。         |
| `expandedKeys`                                     | `string[]`                 |           — | 受控的展开项 key。                                       |
| `defaultExpandedKeys`                              | `string[]`                 |        `[]` | 非受控时的初始展开项 key。                               |
| `disabled`                                         | `boolean`                  |     `false` | 禁用菜单交互。                                           |
| `backgroundColor` / `textColor`                    | `string`                   |        主题 | 菜单背景色和文字颜色。                                   |
| `hoverBackgroundColor`                             | `string`                   |        主题 | 鼠标悬停行的背景色。                                     |
| `selectedColor` / `selectedBackgroundColor`        | `string`                   |        主题 | 选中项的文字和图标颜色；只有叶子项显示选中背景。         |
| `disabledColor` / `borderColor` / `scrollbarColor` | `string`                   |        主题 | 禁用文字、边框和兼容旧滚动条滑块颜色。                   |
| `showScrollbar`                                    | `boolean`                  |      `true` | 是否显示并允许拖动滚动条。                               |
| `scrollTop`                                        | `number`                   |           — | 目标逻辑像素偏移，必须是非负有限数。                     |
| `scrollDuration`                                   | `number`                   |         `0` | 动画时长，单位毫秒，必须是非负有限数。                   |
| `scrollbarWidth`                                   | `number`                   |         `6` | 滚动条轨道宽度，单位逻辑像素。                           |
| `scrollbarThumbMinHeight`                          | `number`                   |        `18` | 滑块最小高度，单位逻辑像素。                             |
| `scrollbarTrackColor` / `scrollbarThumbColor`      | `string \| CanvasPaint`    |        主题 | 滚动条轨道和滑块颜色或渐变。                             |
| `scrollbarRadius`                                  | `number`                   |         `3` | 滚动条轨道和滑块圆角。                                   |
| `scrollbarThumbInset`                              | `number`                   |         `1` | 滑块水平内缩。                                           |
| `fontSize`                                         | `number`                   |        `14` | 菜单项字号。                                             |
| `onSelect`                                         | `(key, item) => void`      |           — | 选择叶子项时触发。                                       |
| `onExpandedChange`                                 | `(keys: string[]) => void` |           — | 菜单项展开状态变化时触发。                               |

```tsx
const items: MenuItemData[] = [
    {
        key: 'docs',
        label: '文档',
        icon: 'folder',
        children: [
            { key: 'intro', label: '简介' },
            {
                key: 'components',
                label: '组件',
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

Angular 使用 `<canvas-menu>`，通过 `[items]` 传入数据，并监听 `(select)` 和
`(expandedKeysChange)` 事件。
{% endraw %}
