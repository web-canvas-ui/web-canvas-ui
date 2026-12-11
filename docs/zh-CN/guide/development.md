---
layout: default
title: '组件开发指南'
---

{% raw %}
# Canvas 组件开发指南

本文面向本仓库的组件开发者，说明如何新增一个同时支持 React、Vue、Svelte、Angular 和 uni-app x 的 Canvas 组件。路径均相对于仓库根目录。

## 1. 先理解数据流

```text
框架组件 -> VNode -> prepare 布局 -> SceneNode 协调 -> CanvasRenderer 绘制
                                                   -> 命中测试 / 交互 / 状态更新
```

- 各框架组件只负责把声明转换成共享的 `VNode`，绘制和交互逻辑放在 `src/canvas-ui` 的共享代码中。不要在同一个 Canvas 中混用不同框架的组件。
- `src/canvas-ui/types.ts` 是组件种类和属性映射的公共契约；`src/canvas-ui/scene.ts` 负责按类型和 key 复用节点；`src/canvas-ui/renderer.ts` 按种类选择绘制函数。
- React、Vue、Svelte 和 Angular 使用 Worker 渲染：主线程准备 VNode，再交给 Worker；Worker 在通过 `transferControlToOffscreen()` 转交的画布上运行 `CanvasEngine`，管理场景状态、命中测试和绘制。主线程负责 DOM 事件和原生输入覆盖层。Worker 回调通过异步消息桥接；这些 Web 适配器要求浏览器支持 `Worker` 和 `transferControlToOffscreen()`，没有主线程渲染回退。
- uni-app x 使用原生 Canvas 运行时，并在主线程运行 `CanvasEngine`。它的输入、文件、日期、视频和消息集成使用 uni-app API，不走 Web Worker 路径；请在各目标平台验证原生 API 支持。
- 渲染器已经处理节点的平移、旋转、缩放、可见性和禁用态透明度。绘制函数在节点局部坐标系中从 `(0, 0)` 开始绘制，不要重复应用 `x`、`y` 等变换。
- 下面的示例是**无子节点、无交互**的 `Badge`。容器、可交互组件及浏览器资源型组件还需要后续章节中的条件步骤。

## 2. 创建共享组件

### 2.1 新建目录和实现

新建 `src/canvas-ui/components/Badge/badge.ts`：

```ts
import type { TransformProps } from '../../types';
import { number, string } from '../draw-utils';
import { createComponent } from '../shared';

export interface BadgeProps extends TransformProps {
    width?: number;
    height?: number;
    color?: string;
}

export const Badge = createComponent<BadgeProps>('badge');

export function drawBadge(context: CanvasRenderingContext2D, props: BadgeProps): void {
    const width = number(props.width, 80);
    const height = number(props.height, 24);
    context.fillStyle = string(props.color, '#1677ff');
    context.fillRect(0, 0, width, height);
}
```

`TransformProps` 提供 `x`、`y`、`rotation`、`scaleX`、`scaleY` 和 `visible`。`createComponent` 创建带 kind 标记的 React 场景组件，不创建 DOM 元素。绘制函数应只负责绘制；需要交互规则时，将它们放在同目录的 `logic.ts`。

新建 `src/canvas-ui/components/Badge/index.ts`：

```ts
export { Badge, drawBadge } from './badge';
export type { BadgeProps } from './badge';
```

### 2.2 登记共享类型

按以下顺序修改，三个位置缺一不可：

1. 在 `src/canvas-ui/components/types.ts` 添加 `export type { BadgeProps } from './Badge';`。
2. 在 `src/canvas-ui/types.ts` 顶部从 `./components/types` 导入 `BadgeProps`，并在该文件的 `export type { ... } from './components/types'` 列表中加入 `BadgeProps`，供框架入口转出。
3. 在同一文件的 `ComponentKind` 联合类型中加入 `'badge'`；在 `CanvasComponentProps` 中加入 `badge: BadgeProps;`。kind 字符串必须与 `createComponent` 及各适配器使用的字符串完全一致。

如果组件包含场景子节点，在属性类型中定义 `children`，并参考 `Group` 等组件在 `CanvasComponentProps` 中使用 `Omit<Props, 'children'>`：VNode 的子节点存放在 `children` 字段，而不是节点 props。

### 2.3 注册绘制

修改 `src/canvas-ui/renderer.ts`：

```ts
import { drawBadge } from './components/Badge';
import type { BadgeProps } from './components/Badge';
```

在 `DrawPropsMap` 添加 `badge: BadgeProps;`，在 `drawComponent` 添加 `badge: drawBadge,`。这两个映射使 kind、绘制函数和其 Props 在编译时对应。若绘制还需要引擎注入的内部状态，参考 `ButtonDrawProps`：公开 `BadgeProps` 保持面向用户，另定义内部 `BadgeDrawProps` 并在 `DrawPropsMap` 中使用。

纯容器可能只组织子节点、不需要自己的绘制函数；参考 `Group`。需要裁剪、特殊绘制顺序或浮层时，参考 `renderer.ts` 中的 Grid、Carousel 和 Dialog，不能只添加普通绘制映射。

## 3. 五个适配器接入

组件必须从每个适配器自己的入口导出；只添加共享类型和渲染注册并不会自动生成框架组件。

### React

1. 在 `src/canvas-ui/react/components.ts` 中添加 `export { Badge } from '../components/Badge';`。
2. 在 `src/canvas-ui/react/index.ts` 从 `./components` 导出 `Badge`，并从 `../types` 导出类型 `BadgeProps`。

`compileChildren` 根据共享组件的 kind 标记生成 VNode，不需要给无子节点的组件添加专门分支。如果是容器，在 `react/components.ts` 的 `compileChild` 中将新 kind 加入递归编译 children 的条件；仅声明 `children` 不会自动编译它们。

### Vue

1. 在 `src/canvas-ui/vue/components.ts` 从 `../types` 的类型导入列表加入 `BadgeProps`，并添加：

    ```ts
    export const Badge = createComponent<BadgeProps>('badge');
    ```

2. 在 `src/canvas-ui/vue/index.ts` 从 `./components` 导出 `Badge`，并从 `../types` 导出 `BadgeProps`。
3. 如果是容器，将 kind 加入 `src/canvas-ui/vue/compile.ts` 的子节点递归条件；参考 `Group` 的 slot 编译。

Vue 的 `createComponent` 是该适配器内的工厂，不是 React 共享组件的工厂；不要将 React 的 `Badge` 直接作为 Vue 组件导出。

### Svelte

新建 `src/canvas-ui/svelte/Badge.svelte`，参照 `Rect.svelte`：

```svelte
<script lang="ts">
    import { getContext, onDestroy } from 'svelte';
    import type { BadgeProps } from '../types';
    import { canvasScopeKey, registerNode } from './registry';
    import type { NodeScope } from './registry';

    let props: BadgeProps & { key?: string | number } = $props();
    const scope = getContext<NodeScope>(canvasScopeKey);
    if (!scope) throw new Error('<Badge> must be used inside <Canvas>.');
    const registration = registerNode(scope, 'badge', props as Record<string, unknown>);
    onDestroy(registration.dispose);
    $effect(() => registration.update(props as Record<string, unknown>));
</script>
```

在 `src/canvas-ui/svelte/index.ts` 添加 `export { default as Badge } from './Badge.svelte';`，并在从 `../types` 导出的类型列表中加入 `BadgeProps`。容器组件还需创建并提供子 scope、注册子树并渲染 `children` snippet，参考 `svelte/Group.svelte`；不要仅复制上述叶子组件代码。

### Angular

1. 在 `src/canvas-ui/angular/node-directives.ts` 添加 standalone 指令；所需的 `Directive`、`ElementRef` 和 `CanvasNodeDirective` 已在该文件中：

    ```ts
    @Directive({ selector: 'canvas-badge', standalone: true })
    export class Badge extends CanvasNodeDirective {
        readonly kind = 'badge';
        constructor(elementRef: ElementRef<HTMLElement>) {
            super(elementRef);
        }
    }
    ```

2. 在 `src/canvas-ui/angular/index.ts` 从 `./node-directives` 导出 `Badge`，并从 `../types` 导出 `BadgeProps`。消费者使用时还需把 standalone `Badge` 加到 Angular 组件的 `imports`。
3. 属性由 `CanvasNodeDirective` 集中声明和收集：检查同文件的 `PROP_KEYS` 和 `@AngularInput()`。`Badge` 示例的 `width`、`height`、`color` 已存在；对于新的属性，先在共享 Props 中定义，再同时添加 `PROP_KEYS` 条目与 `@AngularInput() foo?: CanvasNodePropValue<'foo'>;`。仅有类型声明或仅有 Input 都不够。
4. 事件也需要检查 `getProps()` 的回调分发与 `@Output()`：通用 `change`、`click` 等已有实现，但新事件或新参数形状需要显式接入，不能只在 Props 中声明。需要双向绑定时还要处理对应的 `*Change` 输出。参考 `dispatchChange`、`dispatchTimeUpdate`。
5. 如果是容器，将 kind 加入 `src/canvas-ui/angular/Canvas.ts` 的 `compileFrom` 子节点递归条件。

### uni-app x

`src/canvas-ui/uniapp/index.ts` 复用 Vue 场景组件和 Vue 子节点编译器，`src/canvas-ui/uniapp/Canvas.ts` 负责原生 Canvas 生命周期与事件处理。大多数共享叶子组件通过 `src/canvas-ui/uniapp/components.ts` 导出；只有需要平台 API 或覆盖层时才添加适配器专属原生逻辑。除了测试，还应在目标平台验证原生交互。

完成后，在各自 Canvas 内使用 `<Badge ... />`（React、Vue、Svelte、uni-app x）或 `<canvas-badge ...></canvas-badge>`（Angular）。同一个场景只使用当前适配器入口的组件。

## 4. 按需接入交互、状态和生命周期

### 命中测试和指针事件

上面的 `Badge` 是纯展示组件，不会自动收到点击。要支持交互：

1. 在 `src/canvas-ui/engine/nodes.ts` 的 `isInteractive` 中登记 kind，否则 `findHit` 不会将它作为候选目标。
2. 检查同文件 `controlSize` 的尺寸计算和默认值，确保与绘制区域一致。通用默认是 `200 × 36`，不能假设它与新组件绘制默认值相同；非矩形或特殊区域需要在 `src/canvas-ui/engine/hit-test.ts` 中增加对应判断。
3. 在 `src/canvas-ui/engine/interaction.ts` 的 `pointerDown`、`pointerMove`、`pointerUp` 或 `wheel` 中按实际行为路由；复用 `findHit` 得到的局部坐标，不要直接用屏幕坐标。参考 Button 的按下、抬起和取消路径，处理 `disabled`、pointer capture 和拖出控件等情况。
4. 将可复用的计算或状态变化放在 `components/Badge/logic.ts`，由引擎调用；如果有公开回调，加入 `BadgeProps`，并确保框架适配器能传递它。

Canvas 的 `onEvent` 是引擎级事件流，并不等于给新组件自动添加 `onClick`。需要组件级点击回调时，必须在交互代码中显式调用。测试旋转、缩放、重叠、父容器裁剪和禁用态下的命中行为。

### 节点状态和更新

- 使用 `SceneNode.setProps` 更新内部绘制状态；它会在属性改变时标记节点及祖先为 dirty。不要直接修改 `node.props` 后假设场景会自动重绘。
- 动态列表使用稳定且同级唯一的 key。`scene.ts` 按 kind 和 key 复用节点；没有 key 时按位置和类型匹配。移除节点时应清理其持有的资源。
- 设计可受控状态时，明确 `value` / `defaultValue`（或相应名称）的优先级、初始化、事件回调及父组件更新时的行为。参考 `scene.ts` 中的节点协调、`engine/layout.ts` 的预处理和 `engine/state.ts` 的持久状态；不要假设任意新属性会自动保留。验证受控、非受控、重排、删除及重新挂载。
- 状态仅供绘制时，可使用内部 Props，而不是把它们作为公共 API 暴露。需跨帧或跨更新保存的状态按现有模式存放到 `EngineState`，并在移除或 `CanvasEngine.destroy()` 时清理。

### 布局、原生元素和异步资源

下表路径相对于 `src/canvas-ui/`。根据组件能力选择接入点，而不是为每个组件都修改：

| 需求                           | 参考位置                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| 子节点布局、派生尺寸或内部属性 | `engine/layout.ts`、`engine/vnodes.ts`；参考 Grid、Text                                                                  |
| 文本输入、焦点、选区和原生编辑 | `input-bridge.ts`、`engine/text-controls.ts`、`engine/layout.ts`；需要同步透明 DOM 元素、变换、可见性和卸载              |
| 图片、媒体等异步加载           | `image-assets.ts`、`engine/images.ts`；就绪或失败时触发重绘和回调，解绑订阅并释放资源                                    |
| 逐帧动画                       | `engine.ts` 的现有 `requestAnimationFrame` 循环及 `engine/carousel.ts`；仅在需要时标记 dirty，避免给每个组件另建动画循环 |
| 遮罩、弹层、裁剪               | `renderer.ts`、`engine/hit-test.ts`；绘制和命中区域都要考虑父节点变换、可见性与裁剪                                      |

### 主题

如果组件需要主题色，复用 `components/draw-utils.ts` 的 `themeColor`，并在 `src/canvas-ui/theme.scss` 添加对应 CSS 自定义属性的浅色和深色值；显式颜色 Props 优先。修改 SCSS 后运行 `npm run build:theme` 生成 `src/canvas-ui/theme.css`，不要手改生成文件。若需要跟随内置主色主题，还应检查 SCSS 中的主色主题 mixin。

## 5. 验证与文档

仓库 CI 使用 Node.js 24 和 npm。首次准备环境可运行 `npm ci`，开发时运行 `npm run dev`。新增或修改组件时至少覆盖其实际行为：

- 在 `src/canvas-ui/__tests__` 或 `src/canvas-ui/engine/__tests__` 增加 Vitest 测试：默认值、边界、绘制参数、节点协调；交互组件再覆盖命中、禁用、状态与回调。
- 测试环境是 Node，不是 jsdom。优先测试纯函数，Canvas/DOM 依赖按现有测试使用 mock；浏览器中的原生输入、字体、滚动、设备像素比和 pointer 行为还需要实际页面验证。
- 在五个适配器的 Canvas 中验证导入、Props、更新、卸载和事件；测试公开类型及对应包的构建，并在目标平台验证 uni-app 原生 API。增加必要的使用示例和 Props 表，更新适用的 README、主题变量说明。
- 定向运行测试，例如 `npm test -- src/canvas-ui/__tests__/scene-and-node.test.ts`；提交前按改动范围运行 `npm run typecheck`、`npm test`、`npm run eslint:check`、`npm run format:check`。涉及构建或公开包时运行 `npm run build`、`npm run build:packages` 和 `npm run test:packages`；构建脚本会生成或覆盖构建产物。

## 6. 提交前清单

- [ ] `components/<Component>/` 包含 Props、组件标记、绘制函数、入口及必要的 `logic.ts`。
- [ ] `components/types.ts` 和 `types.ts` 的导出、`ComponentKind`、`CanvasComponentProps` 一致。
- [ ] 可绘制组件已注册到 `renderer.ts` 的 `DrawPropsMap` 和 `drawComponent`。
- [ ] React、Vue、Svelte、Angular、uni-app x 组件、类型和各自公开入口均已接入；新增属性及事件已按需接通。
- [ ] 交互组件的命中尺寸、事件路由、禁用态和状态生命周期完整；资源及原生元素可卸载。
- [ ] 必要的主题、使用说明、测试和框架示例已更新。
{% endraw %}
