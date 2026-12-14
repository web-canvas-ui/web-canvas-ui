---
layout: default
title: 'React Native 快速开始'
---

{% raw %}
# React Native

> **开发中：** React Native 支持正在积极开发中，正式稳定版本发布前，API 和原生依赖可能会变化。

React Native 适配器使用 React Native 组件与 WebGPU 渲染，目标平台包括 iOS、Android 和
React Native Web，并保持与 Web Canvas UI 相同的共享组件模型。

```tsx
import { Canvas, Rect, Text } from '@web-canvas-ui/react-native';
```

当前 React Native 支持仍处于实验阶段。接入真实应用时，请验证目标平台的原生配置和功能覆盖，
尤其是 WebGPU 支持、输入框原生编辑、媒体、滚动和弹出层。

如需了解当前集成状态与实现约束，请参阅[组件开发](development.html)。
{% endraw %}
