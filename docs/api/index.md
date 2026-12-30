---
layout: default
title: Components and API
description: >-
    Browse all Web Canvas UI components and API references — Canvas 2D props, events and common
    attributes shared across React, Vue, Svelte, Angular and uni-app x.
---

# Components and API

The framework adapters share component concepts and prop types. For framework-specific child and event binding syntax, see the corresponding quick start. Components must be placed inside the matching framework's `Canvas`; see the [uni-app x quick start](../guide/uniapp.html) for its native Canvas adapter.

Start with [common props](common.html), then choose a component for its props, defaults, and examples.

The existing controls are standard components. Glass components are a separate visual family,
rendered by the same Canvas 2D engine and available in all five adapter entries.

## Glass components

- [GlassButton](glass-button.html) — clear or tinted glass-style button with press feedback.
- [GlassTabs](glass-tabs.html) — glass segmented selector with an animated lens.
- [GlassCard](glass-card.html) — glass container for Canvas content.
- [GlassSlider](glass-slider.html) — glass slider with a refractive thumb.
- [GlassSwitch](glass-switch.html) — glass switch with a refractive thumb.
- [GlassRadio](glass-radio.html) / [GlassCheckbox](glass-checkbox.html) — glass choice controls.
- [GlassInput](glass-input.html) — glass text input with native editing.

## Canvas and custom drawing

- [CanvasView](canvas-view.html) — embed another Canvas's pixels.
- [CustomDraw](custom-draw.html) — custom Canvas 2D drawing.

## Data display

- [Pagination](pagination.html) · [Progress](progress.html) · [Table](table.html)

## Animation

- [Character](character.html) — side-view character animation with configurable joints, walking, running, jumping, and weapons.

## Drawing

- [Circle](circle.html) · [Icon](icon.html) · [Rect](rect.html) · [Text](text.html)

## Feedback and overlays

- [Alert](alert.html) · [Dialog](dialog.html) · [Message](message.html) · [Popover](popover.html) · [Tooltip](tooltip.html)

## Forms and input

- [Button](button.html) · [Counter](counter.html) · [DatePicker](date-picker.html) · [Dropdown](dropdown.html) · [Form and FormItem](form.html)
- [Input](input.html) · [InputNumber](input-number.html) · [Radio and Checkbox](choice.html)
- [Slider](slider.html) · [Switch](switch.html) · [Textarea](textarea.html) · [Upload](upload.html)

## Layout

- [Flex](flex.html) · [Grid](grid.html) · [GridItem](grid-item.html) · [Group](group.html) · [ScrollView](scroll-view.html) · [Stack](stack.html)

## Media

- [Image](image.html) · [Video](video.html)

## Navigation

- [Carousel and CarouselItem](carousel.html) · [Collapse and CollapseItem](collapse.html) · [Menu](menu.html) · [Tabs and TabItem](tabs.html)

For more options, see the [theme guide](../guide/theme.html) and [image export](../guide/export.html).
