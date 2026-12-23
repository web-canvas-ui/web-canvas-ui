---
layout: default
title: 'Carousel 和 CarouselItem'
---

{% raw %}
# `<Carousel>` 和 `<CarouselItem>`

`Carousel` 按子项顺序展示一个 `CarouselItem`，可自动轮播、循环切换，并使用箭头或指示点切换。设置 `vertical` 后会改为垂直滑动，箭头和指示点也沿垂直方向排列。子项内容支持任意 Canvas UI 组件；未显式传入 `activeIndex` 时为非受控模式，默认从第 0 项开始。

通过 Canvas 的 `touchEnabled` 开启触摸拖动后，可在轮播内容上沿轮播方向拖动并松手切换；内部按钮等交互控件仍优先响应自身操作。

| 组件           | 属性                                         | 类型                      | 默认值                                                     | 说明                                                 |
| -------------- | -------------------------------------------- | ------------------------- | ---------------------------------------------------------- | ---------------------------------------------------- |
| `Carousel`     | `width` / `height`                           | `number`                  | 必需                                                       | 轮播视口尺寸，内容超出边界会裁剪。                   |
| `Carousel`     | `activeIndex`                                | `number`                  | —                                                          | 受控当前项索引；配合 `onChange` 更新。               |
| `Carousel`     | `defaultActiveIndex`                         | `number`                  | `0`                                                        | 非受控初始项索引。                                   |
| `Carousel`     | `autoplay`                                   | `boolean`                 | `true`                                                     | 是否自动轮播；少于两项时不自动切换。                 |
| `Carousel`     | `interval`                                   | `number`                  | `3000`                                                     | 自动切换间隔，单位毫秒，最小按 `250` 毫秒处理。      |
| `Carousel`     | `transitionDuration`                         | `number`                  | `450`                                                      | 滑动过渡时长，单位毫秒；设为 `0` 可立即切换。        |
| `Carousel`     | `vertical`                                   | `boolean`                 | `false`                                                    | 垂直滑动，并沿垂直方向排列箭头和指示点。             |
| `Carousel`     | `loop`                                       | `boolean`                 | `true`                                                     | 到达末项后是否循环回首项。                           |
| `Carousel`     | `showArrows` / `showDots`                    | `boolean`                 | `true`                                                     | 是否显示切换箭头和指示点。                           |
| `Carousel`     | `controller`                                 | `CarouselController`      | —                                                          | 提供 `previous()`、`next()` 和 `goTo(index)`。       |
| `Carousel`     | `backgroundColor`                            | `string`                  | `"transparent"`                                            | 轮播视口背景色。                                     |
| `Carousel`     | `arrowColor` / `dotColor` / `activeDotColor` | `string`                  | 主题 / `"#fff"` / `"rgba(255,255,255,0.65)"` / `"#1677ff"` | 箭头、普通指示点和当前指示点颜色；所列颜色为后备值。 |
| `Carousel`     | `onChange`                                   | `(index: number) => void` | —                                                          | 当前项变化回调。                                     |
| `CarouselItem` | 子组件                                       | Canvas UI 组件            | —                                                          | 当前页要显示的内容。                                 |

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

Vue 和 uni-app 模板支持短横线属性，例如
`<Carousel :width="320" :height="180" :transition-duration="0" vertical>`。

Angular 使用 `<canvas-carousel>` 和 `<canvas-carousel-item>`，受控索引变化使用 `(activeIndexChange)`。

React Native 会遵循系统的减少动态效果设置；启用后轮播项立即切换。

```tsx
import { createCarouselController } from '@web-canvas-ui/react/apis';

const controller = createCarouselController();

<Button text="上一张" onClick={controller.previous} />
<Button text="下一张" onClick={controller.next} />
<Carousel controller={controller} width={320} height={180}>
    {/* CarouselItem */}
</Carousel>
```

{% endraw %}
