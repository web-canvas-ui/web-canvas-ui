---
layout: default
title: 'Pagination'
---

{% raw %}
# `<Pagination>`

当前页使用主题强调色，其余页码和翻页按钮使用中性色，并适配浅色和深色主题。

`Pagination` 与数据视图独立：应用自行切分本地数据，或向服务端请求当前页。组合使用示例见 [Table](table.html)。

| 属性                          | 类型                                       | 说明                                                  |
| ----------------------------- | ------------------------------------------ | ----------------------------------------------------- |
| `total`                       | `number`                                   | 必填，非负安全整数，表示数据总数。                    |
| `current`、`defaultCurrent`   | `number`                                   | 受控页码或非受控初始页码，从 1 开始，默认 1。         |
| `pageSize`、`defaultPageSize` | `number`                                   | 受控或非受控初始每页条数，默认 10。                   |
| `pageSizeOptions`             | `number[]`                                 | 可选每页条数，默认 `[10, 20, 50]`；始终包含当前条数。 |
| `onChange`                    | `(page: number, pageSize: number) => void` | 翻页和修改每页条数时触发。                            |
| `onPageSizeChange`            | `(pageSize: number) => void`               | 修改每页条数时，在 `onChange` 之前触发。              |
| `disabled`                    | `boolean`                                  | 禁用所有分页控件。                                    |

页码和每页条数必须是正安全整数。显示的页码会限制在有效范围内；数据为空时显示第 1 页并禁用翻页。修改每页条数会请求回到第 1 页，依次调用 `onPageSizeChange(size)`、`onChange(1, size)`。受控值由应用更新；建议在 `onChange` 中同时更新两个受控属性。大量页码只显示有限窗口和省略号。

React Native 使用相同的分页规则和原生每页条数下拉框。启用 Canvas 的 `accessibility` 后，页码按钮会提供给辅助技术；原生下拉框不受此开关影响。

同时支持通用定位和变换属性。Vue 支持 `:page-size`、`@page-size-change` 等写法。Angular 导入 `Pagination`；`(pageChange)` 输出 `{ page, pageSize }`，`(currentChange)` 和 `(pageSizeChange)` 分别输出对应值。Svelte 从对应框架入口导出 `Pagination`。
{% endraw %}
