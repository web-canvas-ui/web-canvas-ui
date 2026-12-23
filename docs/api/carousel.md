---
layout: default
title: 'Carousel and CarouselItem'
---

{% raw %}
# `<Carousel>` and `<CarouselItem>`

`Carousel` shows one `CarouselItem` at a time in child order, with optional autoplay, looping, prev/next arrows, and indicator dots. Set `vertical` to slide vertically and place controls along the vertical axis. Item content supports any Canvas UI component; when `activeIndex` is not passed explicitly, the carousel runs uncontrolled starting at index 0.

Enable Canvas `touchEnabled` to drag along the carousel axis and release to switch slides. Interactive
controls inside a slide retain their own gestures.

| Component      | Prop                                         | Type                      | Default                                                     | Description                                                                     |
| -------------- | -------------------------------------------- | ------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `Carousel`     | `width` / `height`                           | `number`                  | Required                                                    | Viewport size; content overflowing the bounds is clipped.                       |
| `Carousel`     | `activeIndex`                                | `number`                  | —                                                           | Controlled current index; combine with `onChange` to update.                    |
| `Carousel`     | `defaultActiveIndex`                         | `number`                  | `0`                                                         | Uncontrolled initial index.                                                     |
| `Carousel`     | `autoplay`                                   | `boolean`                 | `true`                                                      | Whether to auto-advance; disabled when there are fewer than two items.          |
| `Carousel`     | `interval`                                   | `number`                  | `3000`                                                      | Autoplay interval in ms; treated as a minimum of `250`.                         |
| `Carousel`     | `transitionDuration`                         | `number`                  | `450`                                                       | Slide transition duration in ms; set `0` to switch instantly.                   |
| `Carousel`     | `vertical`                                   | `boolean`                 | `false`                                                     | Slides vertically and places arrows and indicator dots along the vertical axis. |
| `Carousel`     | `loop`                                       | `boolean`                 | `true`                                                      | Whether to loop back to the first item at the end.                              |
| `Carousel`     | `showArrows` / `showDots`                    | `boolean`                 | `true`                                                      | Whether to show the prev/next arrows and indicator dots.                        |
| `Carousel`     | `backgroundColor`                            | `string`                  | `"transparent"`                                             | Viewport background color.                                                      |
| `Carousel`     | `arrowColor` / `dotColor` / `activeDotColor` | `string`                  | theme / `"#fff"` / `"rgba(255,255,255,0.65)"` / `"#1677ff"` | Arrow, inactive dot and active dot colors; the listed colors are fallbacks.     |
| `Carousel`     | `onChange`                                   | `(index: number) => void` | —                                                           | Fires when the active index changes.                                            |
| `Carousel`     | `controller`                                 | `CarouselController`      | —                                                           | Exposes `previous()`, `next()`, and `goTo(index)`.                              |
| `CarouselItem` | Children                                     | Canvas UI components      | —                                                           | Content shown for this slide.                                                   |

```tsx
<Carousel width={320} height={180} interval={4000} onChange={setActiveIndex}>
    <CarouselItem>
        <Image width={320} height={180} src="/banner-one.jpg" objectFit="cover" />
    </CarouselItem>
    <CarouselItem>
        <Image width={320} height={180} src="/banner-two.jpg" objectFit="cover" />
    </CarouselItem>
</Carousel>
```

Vue and uni-app templates support kebab-case attributes, such as
`<Carousel :width="320" :height="180" :transition-duration="0" vertical>`.

Angular uses `<canvas-carousel>` and `<canvas-carousel-item>`; controlled index changes use `(activeIndexChange)`.

React Native respects the system reduced-motion setting and switches slides instantly when it is enabled.

```tsx
import { createCarouselController } from '@web-canvas-ui/react/apis';

const controller = createCarouselController();

<Button text="Previous" onClick={controller.previous} />
<Button text="Next" onClick={controller.next} />
<Carousel controller={controller} width={320} height={180}>
    {/* CarouselItem */}
</Carousel>
```

{% endraw %}
