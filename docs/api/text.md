---
layout: default
title: 'Text'
---

{% raw %}
# `<Text>`

Draws single-line or auto-wrapped text. The node reports the box its rendered lines actually need, so containers such as `<CollapseItem>` can size themselves to it. Supports [Common Props](common.html).

React Native uses native text overlays with the same line spacing and container line limits. On React Native Web, `baseline` uses browser font measurements; font rendering can still vary. On iOS and Android, `alphabetic` uses native text-layout measurements; the other non-default baseline values are not currently supported.

| Prop             | Type                                                                       |           Default | Description                                                                                                     |
| ---------------- | -------------------------------------------------------------------------- | ----------------: | --------------------------------------------------------------------------------------------------------------- |
| `text`           | `string`                                                                   |                 — | Text content.                                                                                                   |
| `fontSize`       | `number`                                                                   |              `16` | Font size, in logical pixels.                                                                                   |
| `width`          | `number`                                                                   |                 — | Max line width; content wraps beyond it. Monospaced CJK characters also wrap based on measured width.           |
| `height`         | `number`                                                                   |                 — | Used to determine the line limit when `maxLines` is unset.                                                      |
| `maxLines`       | `number`                                                                   |                 — | Maximum lines to show; the last visible line is cut with an ellipsis.                                           |
| `fontFamily`     | `string`                                                                   | system font stack | Font family. The default prioritizes `system-ui` and falls back to platform fonts.                              |
| `fontWeight`     | `'normal' \| 'bold'`                                                       |        `'normal'` | Font weight.                                                                                                    |
| `color`          | `string`                                                                   |  theme / `"#333"` | Font color.                                                                                                     |
| `textDecoration` | `'none' \| 'underline' \| 'line-through' \| 'overline' \| combined values` |          `'none'` | Text decoration; combine lines in the order `underline overline line-through`.                                  |
| `baseline`       | `CanvasTextBaseline`                                                       |           `"top"` | Canvas text baseline.                                                                                           |
| `textAlign`      | `CanvasTextAlign`                                                          |          `"left"` | Horizontal alignment within the text box; only `center` and `right` are special, other values render as `left`. |
| `onClick`        | `() => void`                                                               |                 — | Click callback.                                                                                                 |
{% endraw %}
