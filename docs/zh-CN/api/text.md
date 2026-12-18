---
layout: default
title: 'Text'
---

{% raw %}
# `<Text>`

绘制单行或自动换行文本。节点会报告排版后各行的实际占用尺寸，`<CollapseItem>` 等容器可据此自适应高度。支持[通用属性](common.html)。

React Native 使用原生文字覆盖层，并采用相同的行距和容器行数限制。React Native Web 根据浏览器字体测量支持 `baseline`；字体渲染仍可能因平台略有差异。iOS 和 Android 使用原生文字排版指标支持 `alphabetic`，其他非默认基线暂不支持。

| 属性             | 类型                                                              |          默认值 | 说明                                                                                                |
| ---------------- | ----------------------------------------------------------------- | --------------: | --------------------------------------------------------------------------------------------------- |
| `text`           | `string`                                                          |               — | 文本内容。                                                                                          |
| `fontSize`       | `number`                                                          |            `16` | 字号，单位为逻辑像素。                                                                              |
| `width`          | `number`                                                          |               — | 最大行宽；超出后自动换行。中文等宽字符也会按测量宽度换行。                                          |
| `height`         | `number`                                                          |               — | 未设置 `maxLines` 时，用于计算可显示的行数。                                                        |
| `maxLines`       | `number`                                                          |               — | 最大显示行数；最后一行超出部分以省略号截断。                                                        |
| `fontFamily`     | `string`                                                          |  `"sans-serif"` | 字体族。                                                                                            |
| `fontWeight`     | `'normal' \| 'bold'`                                              |      `'normal'` | 字体粗细。                                                                                          |
| `color`          | `string`                                                          | 主题 / `"#333"` | 字体颜色。                                                                                          |
| `textDecoration` | `'none' \| 'underline' \| 'line-through' \| 'overline' \| 组合值` |        `'none'` | 文本装饰线：无、下划线、删除线、上划线或组合；组合时按 `underline overline line-through` 顺序填写。 |
| `baseline`       | `CanvasTextBaseline`                                              |         `"top"` | Canvas 文本基线。                                                                                   |
| `textAlign`      | `CanvasTextAlign`                                                 |        `"left"` | 文本区域内的水平对齐；仅 `center` 和 `right` 特殊处理，其他值按 `left` 绘制。                       |
| `onClick`        | `() => void`                                                      |               — | 点击回调。                                                                                          |
{% endraw %}
