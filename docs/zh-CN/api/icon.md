---
layout: default
title: 'Icon'
---

{% raw %}
# `<Icon>`

原创通用矢量图标，不依赖图标字体或外部图片。支持[通用属性](common.html)。

| 属性          | 类型                   |          默认值 | 说明                                                                         |
| ------------- | ---------------------- | --------------: | ---------------------------------------------------------------------------- |
| `name`        | `IconName`             |            必需 | 图标名称，见下方名称清单。                                                   |
| `size`        | `number`               |            `24` | 图标宽高。                                                                   |
| `color`       | `string`               | 主题 / `"#333"` | 图标颜色；可通过 `--canvas-ui-icon-color` 设置主题默认色。                   |
| `variant`     | `"outline" \| "solid"` |     `"outline"` | `outline` 为线框；`solid` 填充适合的图形并镂空内部细节，纯线条图标保留线框。 |
| `strokeWidth` | `number`               |             `2` | 线宽，也用于设置实心图标内部细节的宽度。                                     |
| `onClick`     | `() => void`           |               — | 点击回调。                                                                   |

支持 `home`、`house`、`building`、`apartment`、`store`、`mapPin`、`map`、`globe`、`compass`、`navigation`、`flag`、`mountain`、`tree`、`leaf`、
`flower`、`sun`、`moon`、`cloud`、`rain`、`snow`、`fire`、`water`、`wind`、`car`、`bus`、`train`、`plane`、`bicycle`、`ship`、`rocket`、`truck`、
`walk`、`phone`、`message`、`mail`、`bell`、`calendar`、`clock`、`alarm`、`camera`、`image`、`video`、`music`、`microphone`、`headphones`、`play`、
`pause`、`stop`、`record`、`volume`、`wifi`、`bluetooth`、`battery`、`signal`、`power`、`monitor`、`laptop`、`tablet`、`keyboard`、`mouse`、`printer`、
`folder`、`file`、`document`、`download`、`upload`、`share`、`link`、`search`、`settings`、`sliders`、`menu`、`close`、`check`、`plus`、`minus`、`edit`、
`trash`、`copy`、`save`、`lock`、`unlock`、`key`、`user`、`users`、`heart`、`star`、`bookmark`、`cart`、`bag`、`gift`、`creditCard`、`wallet`、`chart`、
`pieChart`、`barChart`、`analytics`、`shield`、`warning`、`info`、`help`、`question`、`tag`、`puzzle`、`code`、`database` 和 `cloudDownload`。

```tsx
<Icon name="search" x={16} y={16} size={28} color="#1677ff" />
<Icon name="heart" x={56} y={16} variant="solid" color="#e74c3c" />
```
{% endraw %}
