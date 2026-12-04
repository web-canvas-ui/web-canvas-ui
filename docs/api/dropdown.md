---
layout: default
title: 'Dropdown'
---

{% raw %}
# `<Dropdown>`

Canvas-drawn dropdown select. Supports [Common Props](common.html).

| Prop                | Type                              |             Default | Description                                                             |
| ------------------- | --------------------------------- | ------------------: | ----------------------------------------------------------------------- |
| `width` / `height`  | `number`                          |        `200` / `36` | Control size.                                                           |
| `options`           | `Array<string \| DropdownOption>` |            Required | Option list; string options use the same value for label and value.     |
| `value`             | `string`                          |                   — | Controlled selected value.                                              |
| `defaultValue`      | `string`                          |                   — | Uncontrolled initial value.                                             |
| `placeholder`       | `string`                          |       `"Select..."` | Text shown when nothing is selected.                                    |
| `searchable`        | `boolean`                         |             `false` | Show a search input with case-insensitive substring matching on labels. |
| `clearable`         | `boolean`                         |             `false` | Show a clear button that calls `onChange('')`.                          |
| `maxVisibleOptions` | `number`                          |                   — | Maximum visible option rows; a positive integer. Omit for no limit.     |
| `disabled`          | `boolean`                         |             `false` | Disables interaction.                                                   |
| `fontSize`          | `number`                          |                `14` | Font size.                                                              |
| `color`             | `string`                          |    theme / `"#333"` | Text color; the arrow fallback is `"#555"`.                             |
| `bgColor`           | `string`                          |    theme / `"#fff"` | Control background.                                                     |
| `borderColor`       | `string`                          | theme / `"#d9d9d9"` | Normal border color.                                                    |
| `focusBorderColor`  | `string`                          | theme / `"#1677ff"` | Opened border color.                                                    |
| `borderRadius`      | `number`                          |                 `4` | Corner radius.                                                          |
| `onChange`          | `(value: string) => void`         |                   — | Selection change callback.                                              |

`DropdownOption` type:

| Prop       | Type      | Description                     |
| ---------- | --------- | ------------------------------- |
| `label`    | `string`  | Display text.                   |
| `value`    | `string`  | Option value.                   |
| `disabled` | `boolean` | Whether the option is disabled. |

Select search results with a mouse or touch, or use the arrow keys and Enter in the search input; Escape closes it. The native select remains available for keyboard selection. A limited list can be scrolled with the wheel or by dragging with a mouse or touch; enabled options under the pointer are highlighted. Clearing uses `''`, so do not use an empty string as an option value when clearing is enabled. Controlled values must be updated in `onChange`. Search and clear accessible names currently use English prefixes.

```tsx
<Dropdown options={['Apple', 'Banana', 'Cherry']} searchable clearable maxVisibleOptions={4} />
```

```tsx
<Dropdown
    value={role}
    options={['Admin', { label: 'readOnly', value: 'reader', disabled: false }]}
    onChange={setRole}
/>
```
{% endraw %}
