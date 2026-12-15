---
layout: default
title: 组件与 API
description: >-
    浏览 Web Canvas UI 全部组件与 API 参考：Canvas 2D 组件属性、事件与通用属性，适用于 React、Vue、Svelte、Angular
    与 uni-app x。
---

# 组件与 API

各框架适配器使用相同的组件概念和共享属性类型，具体的子组件与事件绑定语法请参考各框架的快速开始。组件必须放在对应框架的 `Canvas` 中；uni-app x 原生 Canvas 适配器请参阅 [uni-app x 快速开始](../guide/uniapp.html)。

先阅读[通用属性](common.html)，再选择组件查看属性、默认值和示例。

原有控件归为普通组件。Glass 组件是独立的视觉系列，由同一个 Canvas 2D 引擎绘制，五个适配器入口均可使用。

## Glass 组件

- [GlassButton](glass-button.html) — 透明或着色玻璃风格按钮，支持按压反馈。
- [GlassTabs](glass-tabs.html) — 玻璃分段选择器，带滑动选中效果。
- [GlassCard](glass-card.html) — 白色半透明磨砂玻璃容器。
- [GlassSlider](glass-slider.html) — 带折射滑块的玻璃滑动条。
- [GlassSwitch](glass-switch.html) — 带折射圆钮的玻璃开关。
- [GlassRadio](glass-radio.html) / [GlassCheckbox](glass-checkbox.html) — 玻璃单选和多选控件。
- [GlassInput](glass-input.html) — 支持原生编辑的玻璃输入框。

## 画布与自定义绘制

- [Canvas](canvas.html) — 场景容器、事件和重绘。
- [CanvasView](canvas-view.html) — 嵌入其他 Canvas 的画面。
- [CustomDraw](custom-draw.html) — 自定义 Canvas 2D 绘制。

## 布局与基础绘制

- [Group](group.html) · [Stack](stack.html) · [Flex](flex.html) · [ScrollView](scroll-view.html) · [Grid](grid.html) · [GridItem](grid-item.html)
- [Rect](rect.html) · [Circle](circle.html) · [Text](text.html) · [Icon](icon.html)

## 表单与输入

- [Form 与 FormItem](form.html) · [Input](input.html) · [InputNumber](input-number.html) · [Textarea](textarea.html)
- [DatePicker](date-picker.html) · [Radio 与 Checkbox](choice.html) · [Dropdown](dropdown.html)
- [Slider](slider.html) · [Switch](switch.html) · [Button](button.html) · [Upload](upload.html)

## 媒体、展示与导航

- [Image](image.html) · [Video](video.html) · [Progress](progress.html)
- [Alert](alert.html) · [Message](message.html)
- [Carousel 与 CarouselItem](carousel.html) · [Tabs 与 TabItem](tabs.html)
- [Collapse 与 CollapseItem](collapse.html) · [Menu](menu.html) · [Dialog](dialog.html)
- [Tooltip](tooltip.html) · [Popover](popover.html)

更多主题配置和导出选项请参阅[主题指南](../guide/theme.html)和[图片导出](../guide/export.html)。
