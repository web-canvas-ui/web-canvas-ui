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

- [CanvasView](canvas-view.html) — 嵌入其他 Canvas 的画面。
- [CustomDraw](custom-draw.html) — 自定义 Canvas 2D 绘制。

## 数据展示

- [Pagination](pagination.html) · [Progress](progress.html) · [Table](table.html)

## 动画组件

- [Character](character.html) — 可配置关节位置的侧视角色动画，支持走、跑、跳和手持武器。

## 基础绘制

- [Circle](circle.html) · [Icon](icon.html) · [Rect](rect.html) · [Text](text.html)

## 反馈与浮层

- [Alert](alert.html) · [Dialog](dialog.html) · [Message](message.html) · [Popover](popover.html) · [Tooltip](tooltip.html)

## 表单与输入

- [Button](button.html) · [Counter](counter.html) · [DatePicker](date-picker.html) · [Dropdown](dropdown.html) · [Form 与 FormItem](form.html)
- [Input](input.html) · [InputNumber](input-number.html) · [Radio 与 Checkbox](choice.html)
- [Slider](slider.html) · [Switch](switch.html) · [Textarea](textarea.html) · [Upload](upload.html)

## 布局

- [Flex](flex.html) · [Grid](grid.html) · [GridItem](grid-item.html) · [Group](group.html) · [ScrollView](scroll-view.html) · [Stack](stack.html)

## 媒体

- [Image](image.html) · [Video](video.html)

## 导航

- [Carousel 与 CarouselItem](carousel.html) · [Collapse 与 CollapseItem](collapse.html) · [Menu](menu.html) · [Tabs 与 TabItem](tabs.html)

更多主题配置和导出选项请参阅[主题指南](../guide/theme.html)和[图片导出](../guide/export.html)。
