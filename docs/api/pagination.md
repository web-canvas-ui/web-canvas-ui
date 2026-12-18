---
layout: default
title: 'Pagination'
---

{% raw %}
# `<Pagination>`

The current page uses the theme accent; other page and navigation buttons use a neutral
surface. The control follows the active light or dark theme.

`Pagination` is independent of the data view: the application slices local rows or requests the desired page from its server. See the [Table example](table.html) for a combined controlled example.

| Prop                          | Type                                       | Description                                                                   |
| ----------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| `total`                       | `number`                                   | Required non-negative safe integer: total item count.                         |
| `current`, `defaultCurrent`   | `number`                                   | Controlled or initial uncontrolled page, starting at 1; default 1.            |
| `pageSize`, `defaultPageSize` | `number`                                   | Controlled or initial uncontrolled items per page; default 10.                |
| `pageSizeOptions`             | `number[]`                                 | Available sizes; default `[10, 20, 50]`. The current size is always included. |
| `onChange`                    | `(page: number, pageSize: number) => void` | Called for page navigation and size changes.                                  |
| `onPageSizeChange`            | `(pageSize: number) => void`               | Called before `onChange` when the size changes.                               |
| `disabled`                    | `boolean`                                  | Disable all controls.                                                         |

Page and size values must be positive safe integers. The displayed page is clamped to the available range; an empty result displays page 1 with navigation disabled. Changing page size requests page 1 and calls `onPageSizeChange(size)` followed by `onChange(1, size)`. Controlled values remain the owner's responsibility; update both controlled props in response to `onChange`. The page count is represented by a bounded window with ellipses.

React Native uses the same pagination rules and native page-size dropdown. Enable Canvas `accessibility` to expose page buttons to assistive technology; the native dropdown remains accessible independently.

Common positioning and transform props are supported. Vue accepts kebab-case attributes such as `:page-size` and `@page-size-change`. Angular imports `Pagination`; `(pageChange)` emits `{ page, pageSize }`, while `(currentChange)` and `(pageSizeChange)` emit individual values. Svelte exports `Pagination` from its framework entry.
{% endraw %}
