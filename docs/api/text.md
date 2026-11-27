---
layout: default
title: 'Text'
---

{% raw %}
# `<Text>`

Draws single-line or auto-wrapped text. The node reports the box its rendered lines actually need, so containers such as `<CollapseItem>` can size themselves to it. Supports [Common Props](#common-props).

| Prop         | Type                 |          Default | Description                                                                                                     |
| ------------ | -------------------- | ---------------: | --------------------------------------------------------------------------------------------------------------- |
| `text`       | `string`             |                — | Text content.                                                                                                   |
| `fontSize`   | `number`             |             `16` | Font size, in logical pixels.                                                                                   |
| `width`      | `number`             |                — | Max line width; content wraps beyond it. Monospaced CJK characters also wrap based on measured width.           |
| `maxLines`   | `number`             |                — | Maximum lines to show; the last visible line is cut with an ellipsis.                                           |
| `fontFamily` | `string`             |   `"sans-serif"` | Font family.                                                                                                    |
| `color`      | `string`             | theme / `"#333"` | Font color.                                                                                                     |
| `baseline`   | `CanvasTextBaseline` |          `"top"` | Canvas text baseline.                                                                                           |
| `textAlign`  | `CanvasTextAlign`    |         `"left"` | Horizontal alignment within the text box; only `center` and `right` are special, other values render as `left`. |
| `onClick`    | `() => void`         |                — | Click callback.                                                                                                 |
{% endraw %}
