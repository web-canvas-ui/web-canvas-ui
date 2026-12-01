---
layout: default
title: 'Icon'
---

{% raw %}
# `<Icon>`

Original vector icons with no dependency on icon fonts or external images. Supports [Common Props](common.html).

| Prop          | Type                   |          Default | Description                                                                                                                 |
| ------------- | ---------------------- | ---------------: | --------------------------------------------------------------------------------------------------------------------------- |
| `name`        | `IconName`             |         Required | Icon name; see the list below.                                                                                              |
| `size`        | `number`               |             `24` | Icon width and height.                                                                                                      |
| `color`       | `string`               | theme / `"#333"` | Icon color; can be set via `--canvas-ui-icon-color`.                                                                        |
| `variant`     | `"outline" \| "solid"` |      `"outline"` | `outline` uses strokes; `solid` fills suitable shapes and cuts out interior details. Line-only icons retain their outlines. |
| `strokeWidth` | `number`               |              `2` | Stroke width, also used to size solid icon details.                                                                         |
| `onClick`     | `() => void`           |                — | Click callback.                                                                                                             |

Supported: `home`, `house`, `building`, `apartment`, `store`, `mapPin`, `map`, `globe`, `compass`, `navigation`, `flag`, `mountain`, `tree`, `leaf`, `flower`, `sun`, `moon`, `cloud`, `rain`, `snow`, `fire`, `water`, `wind`, `car`, `bus`, `train`, `plane`, `bicycle`, `ship`, `rocket`, `truck`, `walk`, `phone`, `message`, `mail`, `bell`, `calendar`, `clock`, `alarm`, `camera`, `image`, `video`, `music`, `microphone`, `headphones`, `play`, `pause`, `stop`, `record`, `volume`, `wifi`, `bluetooth`, `battery`, `signal`, `power`, `monitor`, `laptop`, `tablet`, `keyboard`, `mouse`, `printer`, `folder`, `file`, `document`, `download`, `upload`, `share`, `link`, `search`, `settings`, `sliders`, `menu`, `close`, `check`, `plus`, `minus`, `edit`, `trash`, `copy`, `save`, `lock`, `unlock`, `key`, `user`, `users`, `heart`, `star`, `bookmark`, `cart`, `bag`, `gift`, `creditCard`, `wallet`, `chart`, `pieChart`, `barChart`, `analytics`, `shield`, `warning`, `info`, `help`, `question`, `tag`, `puzzle`, `code`, `database`, and `cloudDownload`.

```tsx
<Icon name="search" x={16} y={16} size={28} color="#1677ff" />
<Icon name="heart" x={56} y={16} variant="solid" color="#e74c3c" />
```
{% endraw %}
