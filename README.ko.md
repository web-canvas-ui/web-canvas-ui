# Web Canvas UI (React, Vue 3, Svelte, Angular, uni-app x)

[English](./README.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [繁體中文](./README.zh-TW.md) · [Русский](./README.ru.md) · [简体中文](./README.zh-CN.md)

📚 [문서](https://web-canvas-ui.github.io/web-canvas-ui/)

Canvas 2D 기반 선언형 컴포넌트 라이브러리로 **React**, **Vue 3**, **Svelte 5+**, **Angular 17+**, **uni-app x** 어댑터를 제공합니다. 각 프레임워크는 독립된 entry에서 import하고 네이티브 컴포넌트/템플릿 문법을 사용합니다. 하위 Canvas engine과 컨트롤 렌더링 로직은 공통으로 사용되며, 컨트롤의 외형은 Canvas가 그립니다.

![가상 DOM, 실제 DOM 및 Canvas UI 렌더링 성능 비교](./docs/assets/performance-comparison-chart.ko.png)

| 지표                      | 실제 DOM | 가상 DOM | Canvas UI | 장점                                                      |
| ------------------------- | -------- | -------- | --------- | --------------------------------------------------------- |
| 첫 렌더링 (10k 요소)      | 139.2 ms | 418.3 ms | 143.5 ms  | Canvas는 네이티브 DOM과 비슷하고 가상 DOM보다 약 3배 빠름 |
| 유휴 FPS (1k 노드)        | 58.2     | 55.8     | 59.5      | 세 방식 모두 60 FPS 상한에 가까움                         |
| 유휴 FPS (10k 노드)       | 42.5     | 28.3     | 58.7      | DOM 성능이 크게 떨어져도 Canvas는 높은 FPS를 유지         |
| 애니메이션 FPS (1k 노드)  | 56.8     | 52.1     | 58.9      | Canvas가 약간 앞섬                                        |
| 애니메이션 FPS (10k 노드) | 35.2     | 18.7     | 55.3      | Canvas의 우위가 큼: 가상 DOM보다 거의 3배 높음            |

Canvas UI의 핵심 장점은 다음과 같습니다:
<ol>
    <li>첫 화면 렌더링: 네이티브 DOM과 동등하며 가상 DOM 오버헤드가 없음</li>
    <li>대량 노드 확장성: 10k 노드에서도 약 55~59 FPS를 유지하고 DOM은 18~42 FPS로 하락</li>
    <li>애니메이션 성능: 레이아웃/리플로 오버헤드가 없고 GPU 친화적인 즉시 모드 렌더링</li>
    <li>메모리 효율: 가상 DOM 트리, Fiber 노드, 합성 레이어 오버헤드가 없음</li>
</ol>

> **어댑터 안내:** React, Vue, Svelte, Angular, uni-app x는 각각 `@web-canvas-ui/react`, `@web-canvas-ui/vue`, `@web-canvas-ui/svelte`, `@web-canvas-ui/angular`, `@web-canvas-ui/uniapp`에서 import합니다. 호스트 프로젝트에 맞는 entry를 선택하고 어댑터 간 컴포넌트를 섞어 쓰지 마세요. 모든 어댑터는 동일한 engine과 컨트롤 렌더링 구현을 공유합니다.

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

[▶️ table-demo](https://codesandbox.io/p/sandbox/table-demo-x3gtxx)

[▶️ Box2D-physics-demo](https://codesandbox.io/p/sandbox/22x9m6)

[▶️ bounce-demo](https://codesandbox.io/p/sandbox/bounce-demo-rcv23w)

## 환경 및 import

`web-canvas-ui`는 “코어 엔진 + 프레임워크 어댑터” 아키텍처를 사용합니다. uni-app x 프로젝트에는 `@web-canvas-ui/uniapp`을 사용하고, 다른 entry는 각각 React 18+, Vue 3, Svelte 5+, Angular 17+에 사용하세요.

| 프레임워크                  | Entry                         |
| --------------------------- | ----------------------------- |
| React                       | `@web-canvas-ui/react`        |
| Vue 3                       | `@web-canvas-ui/vue`          |
| Svelte 5+                   | `@web-canvas-ui/svelte`       |
| Angular 17+                 | `@web-canvas-ui/angular`      |
| uni-app x                   | `@web-canvas-ui/uniapp`       |
| React Native (experimental) | `@web-canvas-ui/react-native` |

컴포넌트는 해당 어댑터의 Canvas 컨테이너 안에 배치하고, 해당 프레임워크 entry가 export하는 scene 컴포넌트를 사용해야 합니다. Canvas scene 안에 일반 DOM 요소를 넣지 마세요.
