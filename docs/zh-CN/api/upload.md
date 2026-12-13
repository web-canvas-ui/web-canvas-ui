---
layout: default
title: 'Upload'
---

{% raw %}
# `<Upload>`

绘制文件选择按钮，内置矢量图标与文字作为一个整体水平居中显示。点击后打开浏览器本地文件选择器；支持[通用属性](common.html)。

| 属性                     | 类型                                 |                  默认值 | 说明                                                            |
| ------------------------ | ------------------------------------ | ----------------------: | --------------------------------------------------------------- |
| `width` / `height`       | `number`                             |            `120` / `40` | 按钮宽高。                                                      |
| `text`                   | `string`                             |         `"Choose File"` | 按钮文本。                                                      |
| `icon`                   | `IconName`                           |              `"upload"` | 显示在文字前的内置图标，可传 [`<Icon>`](#icon) 中的任意图标名。 |
| `iconSize`               | `number`                             | `round(fontSize × 1.1)` | 图标尺寸。                                                      |
| `accept`                 | `string`                             |                       — | 文件类型筛选，例如 `"image/*,.pdf"`。                           |
| `multiple`               | `boolean`                            |                 `false` | 是否允许选择多个文件。                                          |
| `value` / `defaultValue` | `File[]`                             |                    `[]` | 受控文件列表 / 非受控初始文件列表。                             |
| `maxSize`                | `number`                             |                       — | 单个文件大小上限，单位字节。                                    |
| `disabled`               | `boolean`                            |                 `false` | 禁用文件选择。                                                  |
| `backgroundColor`        | `string`                             |      主题 / `"#1677ff"` | 按钮背景色。                                                    |
| `textColor`              | `string`                             |         主题 / `"#fff"` | 文字和图标颜色。                                                |
| `borderColor`            | `string`                             |                       — | 边框颜色；不传时不绘制边框。                                    |
| `borderRadius`           | `number`                             |                     `6` | 圆角半径。                                                      |
| `fontSize`               | `number`                             |                    `15` | 文字字号。                                                      |
| `onChange`               | `(files: File[]) => void`            |                       — | 选择或删除文件时返回完整列表；取消选择时不触发。                |
| `onReject`               | `(files: UploadRejection[]) => void` |                       — | 被拒文件及原因（`type` 或 `size`）。                            |

```tsx
<Upload accept="image/*" multiple onChange={(files) => console.log(files)} />
<Upload icon="cloud" text="Upload Photos" />
```

文件名和删除按钮显示在上传按钮下方。单选替换原文件，多选追加文件；`accept` 和 `maxSize` 同时用于客户端校验。应用仍需在服务器端校验文件。Angular 使用 `<canvas-upload>`、`(change)` 和 `(reject)`。

### React Native

请安装包的 peer 依赖，包括 `@react-native-documents/picker` 和 `react-native-video`（第 6 版），
并完成对应的 iOS/Android 原生配置。iOS 和 Android 返回 `UploadFileInfo` 对象
（`name`、`path`、`size`、`type`），React Native Web 返回浏览器 `File` 对象。原生选择器显示所有文件类型，
选择后再按 `accept` 校验；无法获取文件大小时不会选中该文件，并会记录错误。上传界面是原生覆盖层，
不包含在 Canvas 导出和玻璃背景采样中，层级和裁剪也可能与 Canvas 内容不同。
{% endraw %}
