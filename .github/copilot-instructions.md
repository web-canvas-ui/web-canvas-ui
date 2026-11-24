# Copilot instructions

## Build, test, and lint

Use Node.js 24 and npm, as in `.github/workflows/ci.yml`. Install dependencies with `npm ci`.

```sh
npm run dev
npm run build
npm run typecheck
npm run eslint:check
npm run format:check
npm test
npm run build:theme
```

Run one test file with `npm test -- src/canvas-ui/__tests__/scene-and-node.test.ts`, or filter by test name with `npm test -- -t "SceneNode"`. Vitest runs in Node (not jsdom); tests are under `src/canvas-ui/__tests__/**/*.test.ts`.

## Architecture

Web Canvas UI is one Canvas 2D engine with four framework adapters (React, Vue, Svelte, Angular). Each adapter has its own public entry and native framework components; all compile their children to the shared `VNode` contract in `src/canvas-ui/types.ts` and use `CanvasEngine` (`src/canvas-ui/engine.ts`). Do not mix components from different adapters in one Canvas tree.

The engine prepares and lays out VNodes, reconciles them into keyed `SceneNode`s (`scene.ts`), then `CanvasRenderer` draws the scene (`renderer.ts`). Pointer and wheel behavior is handled by engine modules under `engine/`; `EngineState` holds state that persists between updates and frames. The framework adapters own lifecycle and browser event wiring, not drawing or interaction logic.

Controls are rendered to Canvas. Text-entry controls use `WebInputBridge` to position transparent native inputs over the Canvas for browser editing and caret behavior; file selection and media loading likewise use browser APIs managed by the shared engine.

## Repository conventions

- A control's shared implementation is in `src/canvas-ui/components/<Control>/`. Keep its public Props type and Canvas drawing function together; place interaction/business logic in `logic.ts` where appropriate. Shared prop types are re-exported through `components/types.ts` and `types.ts`.
- When adding or changing a control, keep its kind and props contract, draw dispatch in `src/canvas-ui/components.ts`, and exports/wrappers in each applicable framework adapter in sync. Route behavior through the shared engine rather than duplicating it in adapters.
- Preserve stable component keys when reconciling dynamic children: keyed scene nodes retain state across reorder/update. Unkeyed children are matched by position and type.
- Keep draw functions focused on Canvas rendering and interaction logic in shared component logic/engine modules. Add pure behavior tests to the existing Vitest suite where practical.
- Theme source is `src/canvas-ui/theme.scss`; `src/canvas-ui/theme.css` is generated. Regenerate it with `npm run build:theme` rather than editing the CSS directly.
- Formatting follows `.prettierrc` (four spaces, single quotes, semicolons, trailing commas, 100-column width). ESLint allows intentionally unused names when prefixed with `_`.
