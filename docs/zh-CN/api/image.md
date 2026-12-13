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

Worker 对同源或允许跨域的图片使用 Canvas 渲染。加载失败时会尝试使用无 CORS 的原生图片覆盖层；仅重试也失败时调用 `onError`，浏览器仍可能输出首次 CORS 错误。轮播图的箭头和圆点仍会显示在覆盖层图片上方。覆盖层图片不包含在 Canvas 导出中，其层级和裁剪也可能与其他 Canvas 内容不同。

React Native 使用原生图片覆盖层，其层级、裁剪和透过玻璃效果的显示可能与 Canvas 绘制内容不同。
{% endraw %}
