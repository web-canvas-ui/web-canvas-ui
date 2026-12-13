---
layout: default
title: 'Grid'
---

{% raw %}
# `<Grid>`

按顺序将子组件放入固定尺寸单元格，填满指定列数后换到下一行。`Grid` 不绘制背景；它是布局容器，可像 `Group` 一样使用变换属性。

React Native 使用独立原生画布层支持滚动、虚拟化、跨行跨列及 Grid 变换。固定高度时内容和弹层会被滚动视口裁剪；这些画布层不包含在父 Canvas 导出中，层级也可能与 Canvas 内容不同。未设置固定高度的变换还受设备 WebGPU 纹理尺寸上限限制。

| 属性         | 类型                          | 必需 |  默认值 | 说明                                                                                                               |
| ------------ | ----------------------------- | ---: | ------: | ------------------------------------------------------------------------------------------------------------------ |
| `columns`    | `number`                      |   是 |       — | 每行列数，必须是正整数。                                                                                           |
| `width`      | `number`                      |   否 |       — | Grid 总宽度。未传 `cellWidth` 时必需，扣除列间 gap 后平均分配给各列；传入 `cellWidth` 时也可省略，宽度按列数计算。 |
| `height`     | `number`                      |   否 |       — | 固定可视高度。超出部分裁剪，并显示滚动条；可在 Grid 内滚轮滚动。                                                   |
| `cellWidth`  | `number`                      |   否 |       — | 固定单元格逻辑宽度；传入时优先于 `width` 自动分配。必须为正数。                                                    |
| `cellHeight` | `number`                      |   是 |       — | 单元格逻辑高度，必须为正数。                                                                                       |
| `gap`        | `number`                      |   否 |     `0` | 行和列之间相同的间距，不能为负数。                                                                                 |
| `virtual`    | `boolean`                     |   否 | `false` | 开启虚拟化，必须设置 `height`。                                                                                    |
| `onScroll`   | `(scrollTop: number) => void` |   否 |       — | 滚动位置变化回调，单位为逻辑像素。                                                                                 |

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

条件允许时，静态虚拟 Grid 在其他组件重绘时复用缓存；滚动、内容或主题变化时重新绘制。包含视频、图片、`CustomDraw` 或 `CanvasView` 的 Grid 不使用该绘制缓存，以保持动态内容更新。React 中还可用 `useMemo` 缓存整个 Grid 元素，避免其他状态变化时重新创建和编译大量子项；依赖项应包含数据及所有影响列表内容的值：

Worker 也可复用未变化的 React 虚拟 Grid，避免重复传输子项。包含表单、`CustomDraw`、`CanvasView` 或可转移位图的 Grid 仍会重新传输，以保持原有行为。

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
```
{% endraw %}
