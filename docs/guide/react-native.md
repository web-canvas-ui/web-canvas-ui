---
layout: default
title: 'React Native quick start'
---

{% raw %}
# React Native

> **In development:** React Native support is being actively developed. APIs and native
> dependencies may change before the stable release.

The React Native adapter uses React Native components and WebGPU rendering. It is intended for
iOS, Android, and React Native Web targets, while preserving the shared Web Canvas UI component
model.

```tsx
import { Canvas, Rect, Text } from '@web-canvas-ui/react-native';
```

React Native support is currently experimental. Native setup and platform coverage should be
verified for the target application, especially WebGPU support, input overlays, media, scrolling,
and popovers.

For the current integration status and implementation constraints, see
[Component development](development.html).
{% endraw %}
