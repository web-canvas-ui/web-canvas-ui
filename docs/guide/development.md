---
layout: default
title: 'Component Development Guide'
---

{% raw %}
# Canvas Component Development Guide

This guide is for component developers in this repository. It explains how to add a Canvas component that supports React, Vue, Svelte, Angular, and uni-app x. All paths are relative to the repository root.

## 1. Understand the Data Flow First

```text
Framework component -> VNode -> prepare layout -> SceneNode reconciliation -> CanvasRenderer drawing
                                                                     -> hit testing / interaction / state updates
```

- Framework components are only responsible for converting declarations into the shared `VNode`. Drawing and interaction logic belong in the shared code under `src/canvas-ui`. Do not mix components from different frameworks in the same Canvas.
- `src/canvas-ui/types.ts` is the public contract for component kinds and props; `src/canvas-ui/scene.ts` reuses nodes by type and key; `src/canvas-ui/renderer.ts` selects drawing functions by kind.
- React, Vue, Svelte, and Angular use the Worker renderer: VNodes are prepared on the main thread, then the Worker owns `CanvasEngine`, scene state, hit testing, and drawing directly on the Canvas transferred with `transferControlToOffscreen()`. The main thread handles DOM events and native input overlays. Worker callbacks are asynchronous bridges; browsers must support `Worker` and `transferControlToOffscreen()` (there is no main-thread rendering fallback for these web adapters).
- Uni-app x uses the native Canvas runtime and runs `CanvasEngine` on the main thread. Its input, file, date, video, and message integrations use uni-app APIs; they do not follow the web Worker path. Verify native API support on each target platform.
- The renderer already handles node translation, rotation, scaling, visibility, and disabled-state opacity. Drawing functions start drawing at `(0, 0)` in the node's local coordinate system; do not apply transforms such as `x` and `y` again.
- The example below is a `Badge` with **no children and no interaction**. Containers, interactive components, and components that use browser resources also require the conditional steps in later sections.

## 2. Create the Shared Component

### 2.1 Create the Directory and Implementation

Create `src/canvas-ui/components/Badge/badge.ts`:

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

`TransformProps` provides `x`, `y`, `rotation`, `scaleX`, `scaleY`, and `visible`. `createComponent` creates a React scene component with a kind marker; it does not create a DOM element. The drawing function should only draw. If interaction rules are needed, put them in `logic.ts` in the same directory.

Create `src/canvas-ui/components/Badge/index.ts`:

```ts
export { Badge, drawBadge } from './badge';
export type { BadgeProps } from './badge';
```

### 2.2 Register the Shared Types

Make the following changes in order; all three locations are required:

1. Add `export type { BadgeProps } from './Badge';` to `src/canvas-ui/components/types.ts`.
2. In `src/canvas-ui/types.ts`, import `BadgeProps` from `./components/types` at the top, and add `BadgeProps` to the `export type { ... } from './components/types'` list in that file so framework entry points can re-export it.
3. Add `'badge'` to the `ComponentKind` union in the same file, and add `badge: BadgeProps;` to `CanvasComponentProps`. The kind string must exactly match the strings used by `createComponent` and each adapter.

If the component has scene children, define `children` in its props type and refer to components such as `Group` for using `Omit<Props, 'children'>` in `CanvasComponentProps`: VNode children are stored in the `children` field, not in node props.

### 2.3 Register Drawing

Modify `src/canvas-ui/renderer.ts`:

```ts
import { drawBadge } from './components/Badge';
import type { BadgeProps } from './components/Badge';
```

Add `badge: BadgeProps;` to `DrawPropsMap` and `badge: drawBadge,` to `drawComponent`. These two mappings make the kind, drawing function, and its props correspond at compile time. If drawing also requires internal state injected by the engine, refer to `ButtonDrawProps`: keep the public `BadgeProps` user-facing, define a separate internal `BadgeDrawProps`, and use that in `DrawPropsMap`.

A pure container may only organize child nodes and not need its own drawing function; refer to `Group`. For clipping, special drawing order, or overlays, refer to Grid, Carousel, and Dialog in `renderer.ts`; adding only a regular drawing mapping is not enough.

## 3. Integrate with the Five Adapters

The component must be exported from each adapter's own entry point; adding only the shared types and renderer registration will not automatically generate framework components.

### React

1. Add `export { Badge } from '../components/Badge';` to `src/canvas-ui/react/components.ts`.
2. Export `Badge` from `./components` in `src/canvas-ui/react/index.ts`, and export the `BadgeProps` type from `../types`.

`compileChildren` generates VNodes based on the shared component's kind marker, so no special branch is needed for a component without children. For a container, add the new kind to the condition that recursively compiles children in `compileChild` in `react/components.ts`; declaring `children` alone does not compile them automatically.

### Vue

1. Add `BadgeProps` to the type import list from `../types` in `src/canvas-ui/vue/components.ts`, and add:

    ```ts
    export const Badge = createComponent<BadgeProps>('badge');
    ```

2. Export `Badge` from `./components` in `src/canvas-ui/vue/index.ts`, and export `BadgeProps` from `../types`.
3. For a container, add its kind to the child-recursion condition in `src/canvas-ui/vue/compile.ts`; refer to `Group`'s slot compilation.

Vue's `createComponent` is a factory within that adapter, not the factory for the shared React component; do not export React's `Badge` directly as a Vue component.

### Svelte

Create `src/canvas-ui/svelte/Badge.svelte`, following `Rect.svelte`:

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

Add `export { default as Badge } from './Badge.svelte';` to `src/canvas-ui/svelte/index.ts`, and add `BadgeProps` to the list of types exported from `../types`. A container component also needs to create and provide a child scope, register its subtree, and render the `children` snippet; refer to `svelte/Group.svelte`. Do not simply copy the leaf component code above.

### Angular

1. Add a standalone directive to `src/canvas-ui/angular/node-directives.ts`; `Directive`, `ElementRef`, and `CanvasNodeDirective` are already available in that file:

    ```ts
    @Directive({ selector: 'canvas-badge', standalone: true })
    export class Badge extends CanvasNodeDirective {
        readonly kind = 'badge';
        constructor(elementRef: ElementRef<HTMLElement>) {
            super(elementRef);
        }
    }
    ```

2. Export `Badge` from `./node-directives` in `src/canvas-ui/angular/index.ts`, and export `BadgeProps` from `../types`. Consumers must also add the standalone `Badge` to the Angular component's `imports` when using it.
3. Props are centrally declared and collected by `CanvasNodeDirective`: check `PROP_KEYS` and `@AngularInput()` in the same file. The `width`, `height`, and `color` in the `Badge` example already exist; for new props, define them in the shared Props first, then add both a `PROP_KEYS` entry and `@AngularInput() foo?: CanvasNodePropValue<'foo'>;`. A type declaration alone or an Input alone is not enough.
4. Events also require checking the callback dispatch in `getProps()` and `@Output()`: generic `change`, `click`, and other events already have implementations, but new events or argument shapes must be explicitly wired up and cannot only be declared in Props. For two-way binding, also handle the corresponding `*Change` output. Refer to `dispatchChange` and `dispatchTimeUpdate`.
5. For a container, add its kind to the child-recursion condition in `compileFrom` in `src/canvas-ui/angular/Canvas.ts`.

### Uni-app x

The uni-app x entry in `src/canvas-ui/uniapp/index.ts` reuses Vue scene components and the Vue child compiler, while `src/canvas-ui/uniapp/Canvas.ts` owns native Canvas lifecycle and event handling. Most shared leaf components are exposed through `src/canvas-ui/uniapp/components.ts`; add adapter-specific native behavior only when the component needs platform APIs or overlays. Verify native interactions on target platforms as well as in tests.

After completing the integration, use `<Badge ... />` (React, Vue, Svelte, and uni-app x) or `<canvas-badge ...></canvas-badge>` (Angular) inside the respective Canvas. Use components from the current adapter's entry point in any one scene.

## 4. Integrate Interaction, State, and Lifecycle as Needed

### Hit Testing and Pointer Events

The `Badge` above is a display-only component and will not automatically receive clicks. To support interaction:

1. Register the kind in `isInteractive` in `src/canvas-ui/engine/nodes.ts`; otherwise, `findHit` will not consider it a candidate target.
2. Check the size calculation and defaults in `controlSize` in the same file to ensure they match the drawing area. The generic default is `200 × 36`; do not assume it matches the new component's drawing default. For non-rectangular or special regions, add the corresponding check in `src/canvas-ui/engine/hit-test.ts`.
3. Route according to actual behavior in `pointerDown`, `pointerMove`, `pointerUp`, or `wheel` in `src/canvas-ui/engine/interaction.ts`; reuse local coordinates returned by `findHit` rather than using screen coordinates directly. Refer to Button's press, release, and cancel paths, and handle `disabled`, pointer capture, and cases where the pointer leaves the control.
4. Put reusable calculations or state changes in `components/Badge/logic.ts` and have the engine call them. If there are public callbacks, add them to `BadgeProps` and ensure framework adapters can pass them through.

Canvas's `onEvent` is an engine-level event stream; it does not automatically add `onClick` to a new component. To add a component-level click callback, you must explicitly invoke it in the interaction code. Test hit behavior with rotation, scaling, overlap, parent-container clipping, and the disabled state.

### Node State and Updates

- Use `SceneNode.setProps` to update internal drawing state; when props change, it marks the node and its ancestors as dirty. Do not modify `node.props` directly and assume the scene will redraw automatically.
- Use stable keys that are unique among siblings for dynamic lists. `scene.ts` reuses nodes by kind and key; without a key, it matches by position and type. Clean up resources held by a node when removing it.
- When designing controlled state, define the precedence of `value` / `defaultValue` (or equivalent names), initialization, event callbacks, and behavior when the parent updates. Refer to node reconciliation in `scene.ts`, preprocessing in `engine/layout.ts`, and persistent state in `engine/state.ts`; do not assume arbitrary new props will be preserved automatically. Verify controlled and uncontrolled modes, reordering, deletion, and remounting.
- If state is only used for drawing, use internal Props instead of exposing it as part of the public API. Store state that must persist across frames or updates in `EngineState` according to existing patterns, and clean it up when removing a node or calling `CanvasEngine.destroy()`.

### Layout, Native Elements, and Asynchronous Resources

The paths in the table below are relative to `src/canvas-ui/`. Choose integration points based on the component's capabilities rather than changing them for every component:

| Requirement                                         | Reference location                                                                                                                                                         |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Child layout, derived dimensions, or internal props | `engine/layout.ts`, `engine/vnodes.ts`; refer to Grid and Text                                                                                                             |
| Text input, focus, selection, and native editing    | `input-bridge.ts`, `engine/text-controls.ts`, `engine/layout.ts`; synchronize transparent DOM elements, transforms, visibility, and unmounting                             |
| Asynchronous loading, such as images and media      | `image-assets.ts`, `engine/images.ts`; trigger redraws and callbacks when ready or on failure, unsubscribe, and release resources                                          |
| Per-frame animation                                 | Existing `requestAnimationFrame` loop in `engine.ts` and `engine/carousel.ts`; mark dirty only when needed to avoid creating a separate animation loop for every component |
| Masks, overlays, and clipping                       | `renderer.ts`, `engine/hit-test.ts`; account for parent transforms, visibility, and clipping in both drawing and hit areas                                                 |

### Themes

If the component needs theme colors, reuse `themeColor` from `components/draw-utils.ts` and add light and dark values for the corresponding CSS custom property in `src/canvas-ui/theme.scss`; explicit color Props take precedence. After modifying SCSS, run `npm run build:theme` to generate `src/canvas-ui/theme.css`; do not edit the generated file manually. If it needs to follow the built-in primary-color theme, also check the primary-color theme mixin in the SCSS.

## 5. Verification and Documentation

The repository CI uses Node.js 24 and npm. To prepare the environment for the first time, run `npm ci`; during development, run `npm run dev`. When adding or modifying a component, cover at least its actual behavior:

- Add Vitest tests under `src/canvas-ui/__tests__` or `src/canvas-ui/engine/__tests__` for defaults, boundaries, drawing parameters, and node reconciliation; for interactive components, also cover hit testing, disabled state, state, and callbacks.
- The test environment is Node, not jsdom. Prefer testing pure functions and mock Canvas/DOM dependencies as existing tests do; native input, fonts, scrolling, device pixel ratio, and pointer behavior in the browser also need to be verified on an actual page.
- In the Canvas for all five adapters, verify imports, Props, updates, unmounting, and events; test public types and builds for the corresponding packages. Also verify uni-app native APIs on target platforms. Add necessary usage examples and Props tables, and update the applicable README and theme-variable documentation.
- Run targeted tests, for example `npm test -- src/canvas-ui/__tests__/scene-and-node.test.ts`; before submitting, run `npm run typecheck`, `npm test`, `npm run eslint:check`, and `npm run format:check` according to the scope of the changes. For changes involving builds or public packages, run `npm run build`, `npm run build:packages`, and `npm run test:packages`; build scripts generate or overwrite build artifacts.

## 6. Pre-Submission Checklist

- [ ] `components/<Component>/` contains Props, the component marker, drawing function, entry point, and `logic.ts` if needed.
- [ ] Exports in `components/types.ts` and `types.ts`, `ComponentKind`, and `CanvasComponentProps` are consistent.
- [ ] Drawable components are registered in `DrawPropsMap` and `drawComponent` in `renderer.ts`.
- [ ] Components, types, and public entry points are integrated for React, Vue, Svelte, Angular, and uni-app x; new props and events are wired up as needed.
- [ ] Interactive components have complete hit-test dimensions, event routing, disabled-state handling, and state lifecycle; resources and native elements can be unmounted.
- [ ] Necessary themes, usage documentation, tests, and framework examples are updated.
{% endraw %}
