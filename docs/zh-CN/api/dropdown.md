---
layout: default
title: 'Dropdown'
---

{% raw %}
# `<Dropdown>`

Canvas 绘制的下拉选择框。支持[通用属性](common.html)。

| 属性                | 类型                              |             默认值 | 说明                                                 |
| ------------------- | --------------------------------- | -----------------: | ---------------------------------------------------- |
| `width` / `height`  | `number`                          |       `200` / `36` | 控件宽高。                                           |
| `options`           | `Array<string \| DropdownOption>` |               必需 | 选项列表。字符串选项的 label 和 value 相同。         |
| `value`             | `string`                          |                  — | 受控选中值。                                         |
| `defaultValue`      | `string`                          |                  — | 非受控初始值。                                       |
| `placeholder`       | `string`                          |      `"Select..."` | 未选择时显示的文本。                                 |
| `searchable`        | `boolean`                         |            `false` | 展开后显示搜索输入框，按标签不区分大小写地包含匹配。 |
| `clearable`         | `boolean`                         |            `false` | 显示清空按钮；清空时调用 `onChange('')`。            |
| `maxVisibleOptions` | `number`                          |                  — | 最多显示的选项行数，必须是正整数；省略时不限制。     |
| `disabled`          | `boolean`                         |            `false` | 禁用交互。                                           |
| `fontSize`          | `number`                          |               `14` | 字号。                                               |
| `color`             | `string`                          |    主题 / `"#333"` | 文字颜色；箭头后备色为 `"#555"`。                    |
| `bgColor`           | `string`                          |    主题 / `"#fff"` | 控件背景色。                                         |
| `borderColor`       | `string`                          | 主题 / `"#d9d9d9"` | 普通边框颜色。                                       |
| `focusBorderColor`  | `string`                          | 主题 / `"#1677ff"` | 展开时边框颜色。                                     |
| `borderRadius`      | `number`                          |                `4` | 圆角半径。                                           |
| `onChange`          | `(value: string) => void`         |                  — | 选择变化回调。                                       |

`DropdownOption` 类型：

| 属性       | 类型      | 说明             |
| ---------- | --------- | ---------------- |
| `label`    | `string`  | 展示文本。       |
| `value`    | `string`  | 选项值。         |
| `disabled` | `boolean` | 是否禁用该选项。 |

搜索结果列表可通过鼠标、触摸或搜索框中的方向键和 Enter 选择，Escape 关闭搜索框；原生选择框仍支持键盘选择。限定行数后可使用滚轮，或用鼠标/触摸拖动滚动列表；指针下方的可用选项会高亮显示。清空值为 `''`，因此使用清空功能时不要将空字符串用作有效选项值。受控用法须在 `onChange` 中同步值；搜索和清空按钮的无障碍名称使用英文前缀。

```tsx
<Dropdown options={['Apple', 'Banana', 'Cherry']} searchable clearable maxVisibleOptions={4} />
```

```tsx
<Dropdown
    value={role}
    options={['Admin', { label: '只读用户', value: 'reader', disabled: false }]}
    onChange={setRole}
/>
```
{% endraw %}
