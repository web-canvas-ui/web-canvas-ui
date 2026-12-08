---
layout: default
title: 'Textarea'
---

{% raw %}
# `<Textarea>`

多行文本框，继承 `<Input>` 的值、尺寸、样式和回调属性；文本逐字填满当前行后换行，英文单词也可能被拆开；超出固定高度时可在文本框内滚动并显示滚动条；不支持 `type`、`readOnly` 和 `clearable`。额外属性：

| 属性   | 类型     | 说明                                                              |
| ------ | -------- | ----------------------------------------------------------------- |
| `rows` | `number` | 正整数，默认 `1`；高度为 `rows * fontSize * 1.35 + padding * 2`。 |

```tsx
<Textarea width={300} rows={5} value={notes} placeholder="输入多行内容" onChange={setNotes} />
```
{% endraw %}
