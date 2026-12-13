---
layout: default
title: 'Upload'
---

{% raw %}
# `<Upload>`

Draws a file-picker button. A built-in vector icon and the label are drawn together as one horizontally centered group. Clicking opens the browser's native file picker. Supports [Common Props](common.html).

| Prop                     | Type                                 |                 Default | Description                                                                        |
| ------------------------ | ------------------------------------ | ----------------------: | ---------------------------------------------------------------------------------- |
| `width` / `height`       | `number`                             |            `120` / `40` | Button size.                                                                       |
| `text`                   | `string`                             |         `"Choose File"` | Button label.                                                                      |
| `icon`                   | `IconName`                           |              `"upload"` | Built-in icon drawn before the label; use any name from [`<Icon>`](#icon).         |
| `iconSize`               | `number`                             | `round(fontSize × 1.1)` | Icon size.                                                                         |
| `accept`                 | `string`                             |                       — | File type filter, e.g. `"image/*,.pdf"`.                                           |
| `multiple`               | `boolean`                            |                 `false` | Allow multi-selection.                                                             |
| `value` / `defaultValue` | `File[]`                             |                    `[]` | Controlled file list / uncontrolled initial list.                                  |
| `maxSize`                | `number`                             |                       — | Maximum size per file, in bytes.                                                   |
| `disabled`               | `boolean`                            |                 `false` | Disables file selection.                                                           |
| `backgroundColor`        | `string`                             |     theme / `"#1677ff"` | Button background color.                                                           |
| `textColor`              | `string`                             |        theme / `"#fff"` | Label and icon color.                                                              |
| `borderColor`            | `string`                             |                       — | Border color; omitted means no border.                                             |
| `borderRadius`           | `number`                             |                     `6` | Corner radius.                                                                     |
| `fontSize`               | `number`                             |                    `15` | Label font size.                                                                   |
| `onChange`               | `(files: File[]) => void`            |                       — | Receives the complete list after selection or removal; canceled picks do not fire. |
| `onReject`               | `(files: UploadRejection[]) => void` |                       — | Rejected files and their reasons (`type` or `size`).                               |

```tsx
<Upload accept="image/*" multiple onChange={(files) => console.log(files)} />
<Upload icon="cloud" text="Upload Photos" />
```

Files and removal buttons appear below the picker. Single selection replaces the file; multiple selection appends. `accept` and `maxSize` are checked locally; validate files on the server too. Angular uses `<canvas-upload>`, `(change)` and `(reject)`.

### React Native

Install the package's peer dependencies, including `@react-native-documents/picker` and
`react-native-video` (version 6), and complete their native iOS/Android setup. On iOS and Android,
the picker returns `UploadFileInfo` objects (`name`, `path`, `size`, `type`); React Native Web returns
browser `File` objects. Native pickers show all file types and apply `accept` after selection;
files without size metadata cannot be selected and the error is logged. The upload UI is a native
overlay, so it is excluded from Canvas exports and glass backdrop sampling, and its stacking and
clipping can differ from Canvas content.
{% endraw %}
