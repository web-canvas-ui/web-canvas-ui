<div align="center">
  <img src="./src/assets/web-canvas-ui-logo-bright.svg" alt="Project Logo" />
</div>

# Web Canvas UI (React, Vue 3, Svelte, Angular)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [문서](https://web-canvas-ui.github.io/web-canvas-ui/)

Canvas 2D 기반 선언형 컴포넌트 라이브러리로 **React**, **Vue 3**, **Svelte 5+**, **Angular 17+** 어댑터를 제공합니다. 각 프레임워크는 독립된 entry에서 import하고 네이티브 컴포넌트/템플릿 문법을 사용합니다. 하위 Canvas engine과 컨트롤 렌더링 로직은 공통으로 사용되며, 컨트롤의 외형은 Canvas가 그립니다.

> **어댑터 안내:** React, Vue, Svelte, Angular는 각각 `@web-canvas-ui/react`, `@web-canvas-ui/vue`, `@web-canvas-ui/svelte`, `@web-canvas-ui/angular`에서 import합니다. 호스트 Canvas 프레임워크에 맞는 entry를 선택하고 어댑터 간 컴포넌트를 섞어 쓰지 마세요. 모든 어댑터는 동일한 engine과 컨트롤 렌더링 구현을 공유합니다.

> **공용 컴포넌트 계약:** 각 컨트롤은 `src/canvas-ui/components/<Component>/` 아래에 정리됩니다. `<component>.ts`는 Props 타입과 Canvas 렌더 함수를 정의하고, `logic.ts`는 필요한 경우 해당 컨트롤 전용 인터랙션/비즈니스 로직을 담당합니다. 공용 타입은 `components/types.ts`에 모이며 `src/canvas-ui/types.ts`와 각 프레임워크 entry에서 재export됩니다. React, Vue, Svelte, Angular 어댑터는 이 타입 계약을 공유합니다. 자세한 절차는 [컴포넌트 개발 가이드](https://web-canvas-ui.github.io/web-canvas-ui/guide/development.html)를 참고하세요.

### 프로젝트 복제

먼저 저장소를 로컬에 복제하고 프로젝트 디렉터리로 이동합니다:

```bash
git clone https://github.com/web-canvas-ui/web-canvas-ui.git
cd web-canvas-ui
npm install
npm run dev

또는
```

[▶️ ui-demo](https://codesandbox.io/p/sandbox/web-canvas-ui-demo-2jhwsn)

[▶️ form-demo](https://codesandbox.io/p/sandbox/form-demo-drvqqk)

[▶️ echarts-demo](https://codesandbox.io/p/sandbox/echarts-demo-f348dg)

## 환경 및 import

`web-canvas-ui`는 “코어 엔진 + 프레임워크 어댑터” 아키텍처를 사용합니다. 최적의 성능과 네이티브 개발 경험을 위해 호스트 Canvas 프로젝트가 해당 프레임워크(React 19+, Vue 3, Svelte 5+, Angular 17+)에 맞게 설정되어 있는지 확인하세요.

```
npm install @web-canvas-ui/react

npm install @web-canvas-ui/vue

npm install @web-canvas-ui/svelte

npm install @web-canvas-ui/angular
```

| 프레임워크  | Entry                    |
| ----------- | ------------------------ |
| React       | `@web-canvas-ui/react`   |
| Vue 3       | `@web-canvas-ui/vue`      |
| Svelte 5+   | `@web-canvas-ui/svelte`   |
| Angular 17+ | `@web-canvas-ui/angular`  |

컴포넌트는 해당 어댑터의 Canvas 컨테이너 안에 배치하고, 해당 프레임워크 entry가 export하는 scene 컴포넌트를 사용해야 합니다. Canvas scene 안에 일반 DOM 요소를 넣지 마세요.
