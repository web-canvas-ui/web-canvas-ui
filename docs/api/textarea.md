---
layout: default
title: 'Textarea'
---

{% raw %}
# `<Textarea>`

Multi-line text input; inherits value, size, style, and callback props from `<Input>`. Text wraps by character, including within words. Content scrolls inside the box with a visible scrollbar when overflowing; `type`, `readOnly` and `clearable` are not supported. Additional prop:

| Prop   | Type     | Description                                                                          |
| ------ | -------- | ------------------------------------------------------------------------------------ |
| `rows` | `number` | Positive integer; defaults to `3`. Height is `rows * fontSize * 1.35 + padding * 2`. |

```tsx
<Textarea
    width={300}
    rows={5}
    value={notes}
    placeholder="Enter multi-line content"
    onChange={setNotes}
/>
```
{% endraw %}
