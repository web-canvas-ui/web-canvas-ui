---
layout: default
title: 'Grid'
---

{% raw %}
# `<Grid>`

按顺序将子组件放入固定尺寸单元格，填满指定列数后换到下一行。`Grid` 不绘制背景；它是布局容器，可像 `Group` 一样使用变换属性。

`scrollTop` 可设置非负有限的逻辑像素偏移，首次挂载或属性值变化时跳转，并自动限制在可滚动范围内。跳转后仍可手动滚动，重复传入相同的值不会再次跳转。

设置正数 `scrollDuration` 可按指定毫秒数平滑滚动，默认 `0` 为瞬移。动画期间暂不响应手动滚动；若 `scrollTop` 再次变化，将从当前位置滚向新目标，单独修改时长不会重新触发。

Canvas 开启 `touchEnabled` 后，触摸按住滚动条滑块时滑块会放大，松开或取消后恢复；滚动范围不变。

React Native 使用独立原生画布层支持滚动、虚拟化、跨行跨列及 Grid 变换。固定高度时内容和弹层会被滚动视口裁剪；这些画布层不包含在父 Canvas 导出中，层级也可能与 Canvas 内容不同。未设置固定高度的变换还受设备 WebGPU 纹理尺寸上限限制。

| 属性                                          | 类型                          | 必需 |  默认值 | 说明                                                                                                               |
| --------------------------------------------- | ----------------------------- | ---: | ------: | ------------------------------------------------------------------------------------------------------------------ |
| `columns`                                     | `number`                      |   是 |       — | 每行列数，必须是正整数。                                                                                           |
| `width`                                       | `number`                      |   否 |       — | Grid 总宽度。未传 `cellWidth` 时必需，扣除列间 gap 后平均分配给各列；传入 `cellWidth` 时也可省略，宽度按列数计算。 |
| `height`                                      | `number`                      |   否 |       — | 固定可视高度。超出部分裁剪，并显示滚动条；可在 Grid 内滚轮滚动。                                                   |
| `cellWidth`                                   | `number`                      |   否 |       — | 固定单元格逻辑宽度；传入时优先于 `width` 自动分配。必须为正数。                                                    |
| `cellHeight`                                  | `number`                      |   否 |    `50` | 单元格逻辑高度，必须为正数。                                                                                       |
| `gap`                                         | `number`                      |   否 |     `0` | 行和列之间相同的间距，不能为负数。                                                                                 |
| `virtual`                                     | `boolean`                     |   否 | `false` | 开启虚拟化，必须设置 `height`。                                                                                    |
| `onScroll`                                    | `(scrollTop: number) => void` |   否 |       — | 滚动位置变化回调，单位为逻辑像素。                                                                                 |
| `scrollTop`                                   | `number`                      |   否 |       — | 目标逻辑像素偏移，必须是非负有限数。                                                                               |
| `scrollDuration`                              | `number`                      |   否 |     `0` | 动画时长，单位毫秒，必须是非负有限数。                                                                             |
| `showScrollbar`                               | `boolean`                     |   否 |  `true` | 是否显示并允许拖动纵向滚动条。                                                                                     |
| `scrollbarWidth`                              | `number`                      |   否 |     `6` | 滚动条轨道宽度，单位逻辑像素。                                                                                     |
| `scrollbarThumbMinHeight`                     | `number`                      |   否 |    `18` | 滚动条滑块最小高度。                                                                                               |
| `scrollbarTrackColor` / `scrollbarThumbColor` | `string \| CanvasPaint`       |   否 |    主题 | 滚动条轨道和滑块颜色或渐变。                                                                                       |
| `scrollbarRadius`                             | `number`                      |   否 |     `3` | 滚动条轨道和滑块圆角。                                                                                             |
| `scrollbarThumbInset`                         | `number`                      |   否 |     `1` | 滑块水平内缩。                                                                                                     |

直接子组件保留自己的 `x`、`y`，并叠加所在单元格偏移。未传 `cellWidth` 时按 `(width - gap * (columns - 1)) / columns` 计算等宽列；子组件本身的尺寸不会自动拉伸。

`<GridItem>` 会把跨格后的区域下发给它分组的控件。显式声明这两个属性时始终以声明值为准，因此节点可以故意比单元格更窄。

需要按总宽度平均分列时省略 `cellWidth`：

```tsx
<Grid columns={3} width={316} cellHeight={50} gap={8}>
    <Rect width={80} height={40} color="#f5f8fc" />
    <Rect width={80} height={40} color="#e5efff" />
    <Rect width={80} height={40} color="#d5e5ff" />
</Grid>
```

Vue 和 uni-app 模板也支持 `:cell-height="50"`。

Angular 使用 `<canvas-grid [columns]="3" [width]="316" [cellHeight]="50" [gap]="8">`，并在对应组件中导入 `Grid`。

给 Grid 设置 `height` 后，内容超出视口时可以滚轮滚动，子项会被裁剪在固定高度内：

```tsx
<Grid columns={1} width={280} height={180} cellHeight={44} gap={4}>
    {items.map((item) => (
        <GridItem key={item.id}>
            <Text text={item.label} />
        </GridItem>
    ))}
</Grid>
```

大量数据可设置 `<Grid ... height={180} virtual>`（Angular 使用 `[virtual]="true"`）。引擎只挂载可视区域及上下各一行附近的项目，滚动时更新窗口；跨行、跨列仍参与布局。子项离开窗口后会卸载，未受控输入等内部状态会丢失，需由应用使用稳定 key 和受控状态保存。虚拟化按单元格区域判断可见性，不保证显示超出单元格的内容、旋转或缩放后的溢出。布局及框架自身仍需处理全部传入子项，因此首次加载或重建大量子项仍有成本。

虚拟 Grid 仅包含 GridItem、Group、Rect、Circle 和 Text 时，滚动只协调可见子项，无需协调整棵场景树；其他内容仍使用普通协调流程。启用 Canvas 的 `staticCache` 后，符合条件的 Grid 滚动还可局部重绘；不安全或同时发生的其他变化仍可能触发全画布重绘。

条件允许时，静态虚拟 Grid 在其他组件重绘时复用缓存；滚动、内容或主题变化时重新绘制。包含视频、图片、`CustomDraw` 或 `CanvasView` 的 Grid 不使用该绘制缓存，以保持动态内容更新。

### 大列表优化

各框架都应保持项目 key 稳定，在数据不变时避免重新生成数组，并在数据变化时创建新数组。尽量把频繁变化的状态放在列表所在 Canvas 的外部；确实需要大量数据时，可考虑分页或分批加载。虚拟化不会避免框架创建所有传入子节点。

各适配器会尝试复用内容未变的虚拟 Grid。为保证更新正确，包含对象属性或变化的回调引用时可能无法复用；内容、尺寸或项目顺序变化时会重新计算。

**React / React Native**：无需强制使用 `useMemo`。对于很大的列表，仍可缓存整个 Grid，避免父组件更新时重新创建子项；依赖项须包含数据、回调及其他影响内容的值：

```tsx
const grid = useMemo(
    () => (
        <Grid columns={1} width={280} height={180} cellHeight={44} virtual>
            {items.map((item) => (
                <GridItem key={item.id}>
                    <Text text={item.label} />
                </GridItem>
            ))}
        </Grid>
    ),
    [items],
);

// 在 <Canvas> 内渲染 {grid}。
```

React 的 Worker 在可缓存时也会复用未变化的虚拟 Grid，避免重复传输子项。表单、`CustomDraw`、`CanvasView` 或可转移位图等内容仍会重新传输。

**Vue / uni-app**：可把包含 Canvas 的列表放入独立组件，避免无关状态触发它更新；`items` 不变时保持其引用，使用稳定 key：

```vue
<Canvas :width="320" :height="200">
    <Grid v-bind="{ columns: 1, width: 280, height: 180, cellHeight: 44, virtual: true }">
        <GridItem v-for="item in items" :key="item.id">
            <Text :text="item.label" />
        </GridItem>
    </Grid>
</Canvas>
```

分别从对应的 Vue 或 uni-app 入口导入组件，不要混用。

`v-memo` 不是必需的。Vue 中如需减少无关更新时创建大量子节点的开销，可以缓存 Grid：

```vue
<Canvas :width="320" :height="200">
    <Grid v-memo="[items]" v-bind="{ columns: 1, width: 280, height: 180, cellHeight: 44, virtual: true }">
        <GridItem v-for="item in items" :key="item.id">
            <Text :text="item.label" />
        </GridItem>
    </Grid>
</Canvas>
```

依赖数组须包含所有影响 Grid 内容、属性和回调的值；数据变化时替换 `items` 数组，原地修改不会改变数组引用，可能导致显示过期。uni-app x 请先检查目标平台和渲染模式的支持情况；例如 [Web 蒸汽模式不支持 `v-memo`](https://doc.dcloud.net.cn/uni-app-x/web/)。

**Svelte**：使用 keyed `each` 和 `key` 保持项目身份，避免无关状态重建列表数据：

```svelte
<Canvas width={320} height={200}>
    <Grid columns={1} width={280} height={180} cellHeight={44} virtual={true}>
        {#each items as item (item.id)}
            <GridItem key={item.id}><Text text={item.label} /></GridItem>
        {/each}
    </Grid>
</Canvas>
```

**Angular**：使用 `track` 和 `key` 保持项目身份，避免在模板表达式中反复生成列表：

```html
<canvas-ui [width]="320" [height]="200">
    <canvas-grid [columns]="1" [width]="280" [height]="180" [cellHeight]="44" [virtual]="true">
        @for (item of items; track item.id) {
        <canvas-grid-item [key]="item.id">
            <canvas-text [text]="item.label"></canvas-text>
        </canvas-grid-item>
        }
    </canvas-grid>
</canvas-ui>
```
{% endraw %}
