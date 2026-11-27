---
layout: default
title: 'Image'
---

{% raw %}
# `<Image>`

从 `src` 加载图片并绘制到 Canvas 指定尺寸。`objectFit` 支持 `contain`（默认）、`cover`、`fill`、`none` 和 `scale-down`；加载失败时调用 `onError(error)`。Angular 使用 `(imageError)` 事件绑定错误回调。

| 属性               | 类型                                                       | 必需 | 默认值      | 说明                 |
| ------------------ | ---------------------------------------------------------- | ---: | ----------- | -------------------- |
| `src`              | `string`                                                   |   是 | —           | 图片 URL。           |
| `width` / `height` | `number`                                                   |   是 | —           | Canvas 逻辑尺寸。    |
| `objectFit`        | `"contain" \| "cover" \| "fill" \| "none" \| "scale-down"` |   否 | `"contain"` | 图片缩放和裁剪方式。 |
| `onError`          | `(error: Error) => void`                                   |   否 | —           | 图片加载失败回调。   |
| `onClick`          | `() => void`                                               |   否 | —           | 点击回调。           |

```tsx
<Image x={16} y={16} src="/avatar.png" width={96} height={96} objectFit="cover" />
```

远程图片可正常绘制，但浏览器的 CORS 规则仍适用于 Canvas 导出：若图片服务器未授权跨域，包含该图片的 Canvas 可能无法导出为 PNG。
{% endraw %}
